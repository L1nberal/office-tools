"""Repairs what pdf2docx leaves out: ruled lines, colored boxes, bullets, font names and failed pages.

pdf2docx keeps only lines it recognizes as table borders or underlines, and merges form fields into one paragraph.
"""

import io
import re

import pymupdf
from docx import Document
from docx.enum.section import WD_SECTION
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Pt
from fontTools.ttLib import TTFont
from pdf2docx import Converter
from pdf2docx.common.Collection import Collection
from pdf2docx.common.docx import add_float_image, set_columns
from pdf2docx.common.share import decode
from pdf2docx.font.Fonts import Font, Fonts
from pdf2docx.image.ImageBlock import ImageBlock
from pdf2docx.layout.Blocks import Blocks
from pdf2docx.layout.Section import Section
from pdf2docx.page.RawPage import RawPage
from pdf2docx.page.RawPageFitz import RawPageFitz
from pdf2docx.shape.Path import L
from pdf2docx.shape.Shape import Hyperlink, Stroke
from pdf2docx.image.ImageSpan import ImageSpan
from pdf2docx.table.Cell import Cell
from pdf2docx.text.Char import Char
from pdf2docx.text.Line import Line
from pdf2docx.text.Lines import Lines
from pdf2docx.text.TextBlock import TextBlock
from pdf2docx.text.TextSpan import TextSpan
from pdf2docx.common.share import TextAlignment

from .docx_repair import fix_grids, fix_links, fix_pictures
from .pdf_paragraphs import ends, fit_rows, set_paragraph, set_right_edge, write_spacing
from .pdf_styles import mark_styles

CELL_PADDING = 6  # Points between a cell's border and its text, about what Word uses.
BULLETS = {
    "\uf0b7": "•", "\uf0a7": "▪", "\uf06e": "■", "\uf0d8": "➢", "\uf076": "❖", "\uf0fc": "✓", "\uf0a8": "□",
    "\uf06f": "□", "\uf0e0": "→", "\uf0fe": "☑", "\uf02d": "–", "\uf0be": "–",
}
STARTS_ITEM = re.compile(r"^\s*(?:[•▪■◦●○➢❖✓□☐☑\uf000-\uf0ff]|[-–*o]\s|\(?(?:\d{1,3}|[a-zA-Zđ])[.)]\s)")
ENDS_WITH_LEADER = re.compile(r"(?:\.{5,}|…{3,}|_{4,}|-{5,})\s*$")

FONT_NAMES = {
    "liberationserif": "Times New Roman", "timesnewroman": "Times New Roman", "timesnewromanps": "Times New Roman",
    "times": "Times New Roman", "nimbusroman": "Times New Roman", "tinos": "Times New Roman",
    "liberationsans": "Arial", "arial": "Arial", "helvetica": "Arial", "helveticaneue": "Arial", "arimo": "Arial",
    "nimbussans": "Arial", "liberationsansnarrow": "Arial Narrow", "arialnarrow": "Arial Narrow",
    "liberationmono": "Courier New", "couriernew": "Courier New", "couriernewps": "Courier New", "courier": "Courier New",
    "cousine": "Courier New", "carlito": "Calibri", "caladea": "Cambria", "opensymbol": "Arial",
    "segoeui": "Segoe UI", "trebuchetms": "Trebuchet MS", "bookantiqua": "Book Antiqua", "comicsansms": "Comic Sans MS",
    "palatinolinotype": "Palatino Linotype", "centurygothic": "Century Gothic", "calibrilight": "Calibri Light",
    "dejavusans": "Verdana", "symbol": "Arial", "symbolmt": "Arial", "gillsansmt": "Gill Sans MT", "bookmanoldstyle": "Bookman Old Style",
}


def word_font(name: str) -> str:
    """The name Word knows for a font as it's called inside a PDF."""
    name = re.sub(r"^[A-Z]{6}\+", "", name)
    family = re.sub(r"^Metric\s?", "", name)
    family = re.sub(r"[-,\s]*(?:Bold|Italic|Oblique|Regular|Roman|BoldItalic|Ital)+(?:MT)?$", "", family, flags=re.I)
    key = re.sub(r"[\s_-]", "", family).lower()
    return FONT_NAMES.get(key) or FONT_NAMES.get(re.sub(r"mt$", "", key)) or family or name


def _read_fonts(cls, document):
    """Some programs leave the name out of the font itself, so then it comes from the PDF's list of fonts."""
    fonts = []
    for number in {font[0] for page in document for font in page.get_fonts()}:
        listed, kind, _, data = document.extract_font(number)
        if not listed:
            continue
        name, height = cls._normalized_font_name(decode(listed)), None
        try:
            if kind not in ("n/a", "cff"):
                font = TTFont(io.BytesIO(data))
                height = cls.get_line_height_factor(font)
                name = cls.get_font_family_name(font) or name
        except Exception:
            pass  # The listed name is enough.
        fonts.append(Font(descriptor=cls._to_descriptor(name), name=name, line_height=height))
    return cls(fonts)


def _read_text(self, **settings):
    blocks = _library_read_text(self, **settings)
    mark_styles(self.page_engine, blocks)
    return blocks


_library_read_text = RawPageFitz._preprocess_text


# --- Paragraphs ---------------------------------------------------------------


def _first_word_width(row) -> float:
    start = end = None
    for span in row[0].spans:
        for char in getattr(span, "chars", []):
            if char.c.isspace():
                if start is not None:
                    return end - start
                continue
            start = char.bbox[0] if start is None else start
            end = char.bbox[2]
    return (end or 0) - (start or 0)


def _look(row):
    """Size and weight of a row's main text. Icons count as pictures, which have neither."""
    spans = [s for line in row for s in line.spans if isinstance(s, TextSpan) and s.text.strip()]
    if not spans:
        return None
    main = max(spans, key=lambda s: len(s.text))
    return main.size, all(s.flags & 16 for s in spans)


def _starts_paragraph(above, row, right: float) -> bool:
    text_above = "".join(line.text for line in above)
    if ENDS_WITH_LEADER.search(text_above) or STARTS_ITEM.match("".join(line.text for line in row)):
        return True
    a, b = _look(above), _look(row)
    if a and b and (abs(a[0] - b[0]) > 1 or a[1] != b[1]):
        return True
    size = b[0] if b else 10
    if _cell_edge:
        # Too far left of the row above for that to be an indent, and not centered or aligned right.
        (x0, x1), (y0, y1) = ends(above), ends(row)
        if x0 - y0 > 3 * size and abs(x0 + x1 - y0 - y1) > 2 * size and abs(x1 - y1) > size:
            return True
    # The next word would have fitted, so this row ended on purpose.
    return right - above[-1].bbox[2] > _first_word_width(row) + 0.35 * size


_cell_edge = 0  # Right edge of the table cell being grouped into paragraphs, or 0 outside tables.


def _parse_block(self, *ratios):
    """Text in a table cell can use the whole cell, so that's what tells whether a row ended on purpose."""
    global _cell_edge
    _cell_edge = self.parent.working_bbox.x1 - CELL_PADDING if isinstance(self.parent, Cell) else 0
    try:
        _library_parse_block(self, *ratios)
    finally:
        _cell_edge = 0
    # Where most rows end. One row that sticks out would otherwise hide the edge the text was justified to.
    texts = [block for block in self if block.is_text_block]
    rights = [ends(row)[1] for block in texts for row in block.lines.group_by_physical_rows()]
    near = lambda right: sum(abs(right - other) <= 1 for other in rights)
    edge = max(rights, key=near, default=0)
    for block in texts:
        block.edge = edge if near(edge) > 2 else None


_library_parse_block = Blocks.parse_block


def _space_out(above, row):
    """Rows of one paragraph are joined, so their words need a space in between."""
    last, first = above[-1].spans[-1], row[0].spans[0]
    if not (isinstance(last, TextSpan) and isinstance(first, TextSpan) and last.chars and first.chars):
        return
    a, b = last.chars[-1], first.chars[0]
    if a.c.isspace() or b.c.isspace() or a.c in "-\u00ad" or max(a.c, b.c) >= "\u2e80":  # Chinese and Japanese use no spaces.
        return
    space = Char({"c": " ", "bbox": (a.bbox[2], a.bbox[1], a.bbox[2], a.bbox[3])})
    last.chars.append(space)


def _join_rows(self, max_spacing: float):
    """Groups rows by the page's usual gap between them.

    pdf2docx also counts pieces side by side in one row, so on a page full of numbered items it finds no gap at
    all and makes every row a paragraph.
    """
    blocks, lines = [], []

    def close():
        if lines:
            block = TextBlock()
            block.add(lines)
            blocks.append(block)
            lines.clear()

    items = list(self)
    beside = lambda a, b: isinstance(a, Line) and isinstance(b, Line) and a.in_same_row(b)
    gaps = [round(b.bbox[1] - a.bbox[3], 1) for a, b in zip(items, items[1:]) if not beside(a, b)]
    usual = max(gaps, key=lambda gap: sum(abs(gap - other) <= 0.3 for other in gaps), default=0)
    for item in items:
        if not isinstance(item, Line):
            close()
            blocks.append(item)
            continue
        above = lines[-1] if lines else None
        if above is not None and not above.in_same_row(item):
            main = max(above.spans, key=lambda span: len(span.text))
            slack = max(1, 0.25 * main.bbox.height)  # Paragraphs set a little wider than the rest.
            near = item.bbox[1] - above.bbox[3] <= usual + slack and usual <= max_spacing * main.bbox.height
            if item.image_spans or above.image_spans or not near:
                close()
        lines.append(item)
    close()
    return blocks


def _join(self, max_spacing: float):
    return _join_rows(self, max_spacing) if self.is_horizontal_text else _library_join(self, max_spacing)


_library_join = Blocks._join_lines_vertically


def _breaks_out(current, row) -> bool:
    """The rows so far share a left edge and this one starts far to the right of it, like a page number."""
    lefts = [ends(r)[0] for r in current.group_by_physical_rows()][1:]
    size = (_look(row) or (10,))[0]
    return len(lefts) > 1 and max(lefts) - min(lefts) <= 2 and ends(row)[0] - max(lefts) > 2 * size


def _split_paragraphs(self, *_ratios):
    rows = self.group_by_physical_rows()
    for row in rows:
        row.sort_in_line_order()
    if len(rows) == 1 or not self[0].is_horizontal_text:
        return rows if len(rows) == 1 else [self]
    right = max(_cell_edge, *(row[-1].bbox[2] for row in rows))
    result, current = [], Lines()
    current.extend(rows[0])
    for above, row in zip(rows, rows[1:]):
        if _starts_paragraph(above, row, right) or _breaks_out(current, row):
            result.append(current)
            current = Lines()
        else:
            _space_out(above, row)
        current.extend(row)
    result.append(current)
    return result


def _set_line_spacing(self):
    """Measures from row to row. pdf2docx divides the block's height, which squeezes widely spaced text."""
    rows = self.lines.group_by_physical_rows()
    spans = [span for line in self.lines for span in line.spans]
    if len(rows) < 2 or not self.is_horizontal_text or any(not hasattr(span, "line_height") for span in spans):
        return _library_line_spacing(self)
    pitch = (rows[-1].bbox[3] - rows[0].bbox[3]) / (len(rows) - 1)
    natural = sum(max(span.line_height for line in row for span in line.spans) for row in rows) / len(rows)
    self.line_space = max(pitch / natural, 1.0)
    # Word puts the extra room below each row, the last one included.
    self.room_below = (self.line_space - 1) * natural


_library_line_spacing = TextBlock.parse_relative_line_spacing


def _set_horizontal(self, bbox, *settings):
    if not set_paragraph(self, bbox, word_font):
        _library_horizontal(self, bbox, *settings)


_library_horizontal = TextBlock.parse_horizontal_spacing


def _write_span(self, paragraph):
    _library_write_span(self, paragraph)
    if getattr(self, "spread", 0):
        write_spacing(paragraph._p.xpath(".//w:r")[-1], self.spread)


_library_write_span = TextSpan.make_docx


def _set_exact_spacing(self):
    """Like pdf2docx, but measures the whole first row. A bullet alone is shorter, which squeezed the paragraph."""
    rows = self.lines.group_by_physical_rows()
    if not self.is_horizontal_text or len(rows) < 2 or len(rows[0]) < 2:
        return _library_exact_spacing(self)
    height = rows[0].bbox[3] - rows[0].bbox[1]
    self.line_space = (rows[-1].bbox[3] - rows[0].bbox[3]) / (len(rows) - 1)
    self.before_space += height - self.line_space
    if self.before_space < 0:
        self.line_space += self.before_space / len(rows)
        self.before_space = 0.0


_library_exact_spacing = TextBlock.parse_exact_line_spacing


# --- Columns ------------------------------------------------------------------


def _is_column_rule(shape, shapes) -> bool:
    """A tall line that touches no other line, so it separates columns instead of being part of a table."""
    if not (isinstance(shape, Stroke) and shape.vertical and shape.y1 - shape.y0 > 40):
        return False
    near = shape.get_expand_bbox(3.0)
    return not any(s is not shape and isinstance(s, Stroke) and s.horizontal and near.intersects(s.bbox) for s in shapes)


def _column_count(row, before, x0: float, x1: float) -> int:
    """1 or 2. Labels with a value at the far right count as one column."""
    columns = row.group_by_columns()
    if len(columns) != 2:
        return 1
    left, right = columns[0].bbox, columns[1].bbox
    middle = (left[2] + right[0]) / 2
    if before is not None and left[2] <= before[1] and right[0] >= before[0]:
        return 2
    width_left, width_right = middle - x0, x1 - middle
    balanced = 0.5 <= width_left / width_right <= 2
    filled = (left[2] - left[0]) / width_left >= 0.33 and (right[2] - right[0]) / width_right >= 0.33
    return 2 if balanced and filled else 1


def _parse_sections(self, **settings):
    """Splits the page into bands of one or two columns."""
    x0, y0, x1, _ = self.working_bbox
    rules = [s for s in self.shapes if _is_column_rule(s, self.shapes)]
    elements = Collection()
    elements.extend(self.blocks)
    elements.extend([s for s in self.shapes if s not in rules])
    if not elements:
        return []

    bands = []  # [columns, elements, (end of the left column, start of the right one)]
    for row in elements.group_by_rows():
        gap = bands[-1][2] if bands and bands[-1][0] == 2 else None
        count = _column_count(row, gap, x0, x1)
        if count == 1 and gap and (row.bbox[2] <= gap[1] or row.bbox[0] >= gap[0]):
            count = 2  # One column simply ends before the other.
        if count == 2 and row.group_by_columns() and len(row.group_by_columns()) == 2:
            left, right = (c.bbox for c in row.group_by_columns())
            own = (left[2], right[0])
            gap = (max(gap[0], own[0]), min(gap[1], own[1])) if gap else own
        if bands and bands[-1][0] == count:
            bands[-1][1].extend(row)
            bands[-1][2] = gap
        else:
            bands.append([count, Collection(row), gap])

    # A single short row side by side is a line with a tab, not two columns.
    merged = []
    for count, items, _ in bands:
        if count == 2 and items.bbox[3] - items.bbox[1] < settings["min_section_height"]:
            count = 1
        if merged and merged[-1][0] == count == 1:
            merged[-1][1].extend(items)
        else:
            merged.append([count, items])

    sections, reference = [], y0
    for count, items in merged:
        section = self._create_section(count, items, (x0, x1), reference)
        if section:
            # Room left at the bottom of a column doesn't move the text below, so it goes into the next section.
            if count == 1 and sections and len(sections[-1]) == 2:
                section.room_above, section.before_space = section.before_space, 0
            sections.append(section)
            reference = section[-1].bbox[3] if count == 1 else items.bbox[3]
    if sections:
        sections[0].column_rules = rules
    return sections


def _write_section(self, document):
    set_columns(document.sections[-1], [c.bbox[2] - c.bbox[0] for c in self], self.space)
    body = document.element.body
    if getattr(self, "room_above", 0) > 1:
        spacer = document.add_paragraph().paragraph_format
        spacer.space_before = spacer.space_after = Pt(0)
        spacer.line_spacing = Pt(self.room_above)
    for number, column in enumerate(self):
        before = len(body)
        column.make_docx(document)
        if number:
            # A column break, because Word moves a new section's text to the next page when its columns differ.
            first = body[before - 1] if len(body) > before else None
            if first is None or first.tag != qn("w:p"):
                first = document.add_paragraph()._p
                body.insert(before - 1, first)
            run = parse_xml(f'<w:r {nsdecls("w")}><w:br w:type="column"/></w:r>')
            properties = first.find(qn("w:pPr"))
            if properties is None:
                first.insert(0, run)
            else:
                properties.addnext(run)


# --- Pictures -----------------------------------------------------------------


def _float_images(self, gap: float):
    """Also floats pictures that sit beside text. In the text flow they'd push it down and onto another page."""
    _library_float_images(self, gap)
    lines = list(self)
    text = [line for line in lines if not any(isinstance(span, ImageSpan) for span in line.spans)]
    staying = []
    for line in lines:
        beside = [
            t for t in text
            if line not in text and t.bbox[1] < line.bbox[3] and t.bbox[3] > line.bbox[1]
            and line.bbox[3] - line.bbox[1] > 1.6 * (t.bbox[3] - t.bbox[1])
        ]
        if len(line.spans) == 1 and len({round(t.bbox[3]) for t in beside}) > 1:
            image = ImageBlock().from_image(line.spans[0])
            image.set_float_image_block()
            self._floating_image_blocks.append(image)
        else:
            staying.append(line)
    self.reset(staying)
    return self


_library_float_images = Blocks._identify_floating_images


def _stack_behind_text(elements):
    """Word draws floating pictures over the text unless told otherwise. Bigger ones go further back."""
    anchors = [a for e in elements for a in e.iter(qn("wp:anchor"))]
    size = lambda a: int(a.find(qn("wp:extent")).get("cx")) * int(a.find(qn("wp:extent")).get("cy"))
    places = [(a.getparent().getparent(), a.getparent()) for a in anchors]
    for run, drawing in places:
        run.remove(drawing)
    # Word goes by both the number and the order in the file. 251658240 is where its own numbers start.
    for depth, anchor in enumerate(sorted(anchors, key=size, reverse=True)):
        anchor.set("behindDoc", "1")
        anchor.set("relativeHeight", str(251658240 + depth * 1024))
        run, _ = places[depth]
        run.append(anchor.getparent())


# --- Lines and boxes ----------------------------------------------------------


_start_line = L.__init__


def _level_line(self, item):
    """Drawing programs often leave lines a hair off level, and pdf2docx turns those into pictures."""
    _start_line(self, item)
    (x0, y0), (x1, y1) = self.points
    across, down = abs(x1 - x0), abs(y1 - y0)
    if across > 5 and 0 < down < 0.5:
        self.points = [(x0, y0), (x1, y0)]
    elif down > 5 and 0 < across < 0.5:
        self.points = [(x0, y0), (x0, y1)]


def _layouts(layout):
    """The layout itself and every table cell inside it."""
    yield layout
    for block in layout.blocks:
        if block.is_table_block:
            for row in block:
                for cell in row:
                    if cell:
                        yield from _layouts(cell)


def _leftovers(layout):
    return [s for s in layout.shapes if not s.is_determined and not isinstance(s, Hyperlink)]


def _as_border(stroke, layout) -> bool:
    """Turns a rule right under a paragraph into that paragraph's border, so it moves with the text."""
    if not (isinstance(stroke, Stroke) and stroke.horizontal):
        return False
    y = stroke.y0
    blocks = [b for b in layout.blocks if b.is_text_block and b.is_horizontal_text]
    above = [b for b in blocks if b.bbox[3] <= y + 3 and b.bbox[0] < stroke.x1 and b.bbox[2] > stroke.x0]
    if not above:
        return False
    block = max(above, key=lambda b: b.bbox[3])
    gap = max(y - block.bbox[3], 0)
    left, right = layout.working_bbox[0], layout.working_bbox[2]
    text_left = block.bbox[0] - max(-block.first_line_space, 0)
    fits = abs(stroke.x0 - text_left) <= 4 and stroke.x1 >= block.bbox[2] - 2 and stroke.x1 <= right + 8
    if gap > 14 or not fits or block.alignment.name not in ("LEFT", "JUSTIFY") or hasattr(block, "rule"):
        return False
    block.rule = (stroke, gap)
    # Word joins the borders of neighbors with equal indents, so each one differs by a hair.
    layout.rules = getattr(layout, "rules", 0) + 1
    block.right_space = max(right - stroke.x1, 0) + layout.rules % 2 * 0.1
    # The border takes up room that was counted as space around the text.
    taken = gap + stroke.width
    following = [b for b in layout.blocks if b.bbox[1] >= y - 1 and b is not block]
    if following:
        after = min(following, key=lambda b: b.bbox[1])
        after.before_space = max(after.before_space - taken, 0)
    return True


def _hex(color: int) -> str:
    return f"{color:06X}"


_write_block = TextBlock.make_docx


def _write_block_with_rule(self, p):
    if hasattr(self, "placed"):
        fit_rows(self, word_font)
    _write_block(self, p)
    if hasattr(self, "placed"):
        set_right_edge(p, self)
    elif len(self.lines) > 1 and self.alignment in (TextAlignment.LEFT, TextAlignment.JUSTIFY):
        # Word measures text a hair wider, and one extra row can push the end of a full page onto the next.
        p.paragraph_format.right_indent = p.paragraph_format.right_indent - Pt(2)
    if hasattr(self, "rule"):
        stroke, gap = self.rule
        p.paragraph_format.right_indent = Pt(self.right_space)
        size, space = min(max(round(stroke.width * 8), 2), 96), min(round(gap), 31)
        sides = f'<w:bottom w:val="single" w:sz="{size}" w:space="{space}" w:color="{_hex(stroke.color)}"/>'
        p._p.get_or_add_pPr()._insert_pBdr(parse_xml(f"<w:pBdr {nsdecls('w')}>{sides}</w:pBdr>"))
    return p


def _insert_border(properties, border):
    later = ("w:shd", "w:tabs", "w:suppressAutoHyphens", "w:kinsoku", "w:wordWrap", "w:overflowPunct", "w:topLinePunct",
             "w:autoSpaceDE", "w:autoSpaceDN", "w:bidi", "w:adjustRightInd", "w:snapToGrid", "w:spacing", "w:ind",
             "w:contextualSpacing", "w:mirrorIndents", "w:suppressOverlap", "w:jc", "w:textDirection", "w:rPr")
    properties.insert_element_before(border, *later)


def _drawing(shape, number: int):
    """A line or box fixed to its place on the page, behind the text."""
    emu = lambda points: round(points * 12700)
    x0, y0, x1, y1 = shape.bbox
    if isinstance(shape, Stroke):
        flat = shape.horizontal
        x0, x1 = (shape.x0, shape.x1) if flat else (shape.x0, shape.x0)
        y0, y1 = (shape.y0, shape.y0) if flat else (shape.y0, shape.y1)
        form, look = "line", f'<a:ln w="{max(emu(shape.width), 3175)}"><a:solidFill><a:srgbClr val="{_hex(shape.color)}"/></a:solidFill></a:ln>'
    else:
        form, look = "rect", f'<a:solidFill><a:srgbClr val="{_hex(shape.color)}"/></a:solidFill><a:ln><a:noFill/></a:ln>'
    size = f'cx="{emu(x1 - x0)}" cy="{emu(y1 - y0)}"'
    wps = "http://schemas.microsoft.com/office/word/2010/wordprocessingShape"
    return parse_xml(
        f'<w:drawing {nsdecls("w", "wp", "a")} xmlns:wps="{wps}">'
        f'<wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="{number}" behindDoc="1" '
        'locked="0" layoutInCell="0" allowOverlap="1"><wp:simplePos x="0" y="0"/>'
        f'<wp:positionH relativeFrom="page"><wp:posOffset>{emu(x0)}</wp:posOffset></wp:positionH>'
        f'<wp:positionV relativeFrom="page"><wp:posOffset>{emu(y0)}</wp:posOffset></wp:positionV>'
        f'<wp:extent {size}/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/>'
        f'<wp:docPr id="{10000 + number}" name="Shape {number}"/><wp:cNvGraphicFramePr/>'
        f'<a:graphic><a:graphicData uri="{wps}"><wps:wsp><wps:cNvSpPr/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext {size}/></a:xfrm>'
        f'<a:prstGeom prst="{form}"><a:avLst/></a:prstGeom>{look}</wps:spPr><wps:bodyPr/></wps:wsp></a:graphicData></a:graphic>'
        "</wp:anchor></w:drawing>"
    )


def _take_back_room(page):
    """Line spacing already adds room below a paragraph, so the space after it shrinks by as much."""
    for section in page.sections:
        for column in section:
            for layout in _layouts(column):
                blocks = list(layout.blocks)
                for block, following in zip(blocks, blocks[1:]):
                    room = getattr(block, "room_below", 0)
                    if room and following.is_table_block:
                        block.after_space = max(block.after_space - room, 0)
                    elif room:
                        following.before_space = max(following.before_space - room, 0)


def _rescue_shapes(page):
    """Attaches rules to paragraphs and returns every other shape that would be lost."""
    found, white, seen = [], [], set()
    if page.sections:
        found.extend(getattr(page.sections[0], "column_rules", []))
    for section in page.sections:
        for column in section:
            for layout in _layouts(column):
                for shape in _leftovers(layout):
                    key = tuple(round(v) for v in shape.bbox)
                    if key in seen:
                        continue
                    seen.add(key)
                    if shape.color == 0xFFFFFF:
                        white.append(shape)
                        continue
                    if _as_border(shape, layout):
                        continue
                    found.append(shape)
    # White only shows on top of something else.
    under = [pymupdf.Rect(s.bbox) for s in [*found, *page.float_images]]
    found.extend(w for w in white if any(u.get_area() > w.bbox.get_area() and u.intersects(w.bbox) for u in under))
    # Boxes first, so lines end up on top of them.
    return sorted(found, key=lambda s: isinstance(s, Stroke))


# --- Document -----------------------------------------------------------------


def _new_page(document, page, started: bool):
    section = document.add_section(WD_SECTION.NEW_PAGE) if started else document.sections[0]
    section.page_width, section.page_height = Pt(page.rect.width), Pt(page.rect.height)
    section.left_margin = section.right_margin = section.top_margin = section.bottom_margin = 0
    section.header_distance = section.footer_distance = 0


def _add_picture_page(document, page, started: bool):
    """For a page that can't be rebuilt: it stays readable instead of going missing."""
    _new_page(document, page, started)
    image = io.BytesIO(page.get_pixmap(dpi=150).tobytes("png"))
    p = document.add_paragraph()
    p.paragraph_format.space_after = Pt(0)
    # Placed on the page itself. In the text, Word gives it the tiny line height of the section mark and hides it.
    add_float_image(p, image, width=page.rect.width, pos_x=0, pos_y=0)


def _shrink_section_marks(document):
    """The empty paragraphs that end a section would push the text below them down."""
    for mark in document.element.body.xpath("./w:p[w:pPr/w:sectPr][not(w:r)]"):
        properties = mark.pPr
        above = mark.getprevious()
        if above is not None and above.tag == qn("w:p") and above.xpath(".//wp:inline"):
            # Word joins the mark to the line above, and its line height would hide a picture there.
            above.get_or_add_pPr().append(properties.sectPr)
            mark.getparent().remove(mark)
            continue
        spacing = parse_xml(f'<w:spacing {nsdecls("w")} w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>')
        for old in properties.findall(qn("w:spacing")):
            properties.remove(old)
        properties.sectPr.addprevious(spacing)
        properties.sectPr.addprevious(parse_xml(f'<w:rPr {nsdecls("w")}><w:sz w:val="2"/></w:rPr>'))


def _free_page_ends(document):
    """Every page ends with its own break, so the bottom margin only makes full pages spill over."""
    for section in document.sections:
        section.bottom_margin = section.header_distance = section.footer_distance = 0


def _tidy_text(document):
    for run in document.element.body.iter(qn("w:r")):
        for text in run.iter(qn("w:t")):
            if text.text and any(c in BULLETS for c in text.text):
                text.text = "".join(BULLETS.get(c, c) for c in text.text)
    for fonts in document.element.body.iter(qn("w:rFonts")):
        for key, value in fonts.attrib.items():
            if not key.endswith("hint"):
                fonts.set(key, word_font(value))
        name = fonts.get(qn("w:ascii"))
        if name:
            fonts.set(qn("w:cs"), name)


def convert(source: str, target: str):
    Fonts.extract = classmethod(_read_fonts)
    RawPageFitz._preprocess_text = _read_text
    Blocks.parse_block = _parse_block
    Blocks._join_lines_vertically = _join
    Lines.split_vertically_by_text = _split_paragraphs
    TextBlock.make_docx = _write_block_with_rule
    TextBlock.parse_horizontal_spacing = _set_horizontal
    TextSpan.make_docx = _write_span
    TextBlock.parse_relative_line_spacing = _set_line_spacing
    TextBlock.parse_exact_line_spacing = _set_exact_spacing
    L.__init__ = _level_line
    Blocks._identify_floating_images = _float_images
    RawPage.parse_section = _parse_sections
    Section.make_docx = _write_section
    from docx.oxml.text.parfmt import CT_PPr
    CT_PPr._insert_pBdr = _insert_border

    converter = Converter(source)
    try:
        # Guessing at tables without borders squeezes nearby lists into narrow cells.
        settings = {**converter.default_settings, "parse_stream_table": False}
        converter.parse(**settings)
        document, number = Document(), 0
        body = document.element.body
        for index, page in enumerate(converter.pages):
            before = list(body)
            original = converter.fitz_doc[index]
            shapes = []
            try:
                if not page.finalized:
                    raise ValueError("page wasn't parsed")
                _take_back_room(page)
                shapes = _rescue_shapes(page)
                page.make_docx(document)
            except Exception:
                for element in [e for e in body if e not in before and e.tag != qn("w:sectPr")]:
                    body.remove(element)
                _add_picture_page(document, original, bool(before[:-1]))
                continue
            if shapes:
                own = [p for p in document.paragraphs if p._p not in before and not p._p.xpath("./w:pPr/w:sectPr")]
                anchor = own[0] if own else document.add_paragraph()
                for shape in shapes:
                    number += 1
                    anchor.add_run()._r.append(_drawing(shape, number))
            _stack_behind_text([e for e in body if e not in before])
        _tidy_text(document)
        _shrink_section_marks(document)
        fix_links(document.element.body)
        fix_pictures(document.element.body)
        fix_grids(document.element.body, fixed_only=False)
        _free_page_ends(document)
        document.save(target)
    finally:
        converter.close()
