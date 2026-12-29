"""Rewrites the parts of a Word file that Word reads one way and LibreOffice another."""

import io
import re
import subprocess
import zipfile
from functools import lru_cache

from lxml import etree
from PIL import ImageFont

W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
A = "http://schemas.openxmlformats.org/drawingml/2006/main"
WP = "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
SERIF = re.compile(
    r"serif|roman|times|garamond|georgia|cambria|playfair|merriweather|lora|baskerville|didot|bodoni|caslon"
    r"|minion|palatino|antiqua|century s|slab|crimson|libertine|vollkorn|spectral|song|ming|mincho|batang", re.I,
)
MONO = re.compile(r"mono|courier|consolas|code|typewriter", re.I)


SYMBOL_ASCENT = 1.005  # Height of the Symbol font above the baseline, as a multiple of the text size.


def w(name: str) -> str:
    return f"{{{W}}}{name}"


def fix_links(root):
    """Lifts links out of the run around them. LibreOffice drops links that sit inside a run."""
    for link in list(root.iter(w("hyperlink"))):
        outer = link.getparent()
        if outer.tag != w("r"):
            continue
        look = outer.find(w("rPr"))
        for run in link.findall(w("r")):
            if look is not None:
                own = run.find(w("rPr"))
                if own is not None:
                    run.remove(own)
                run.insert(0, etree.fromstring(etree.tostring(look)))
        rest = [e for e in outer[outer.index(link) + 1:]]
        outer.addnext(link)
        if rest:
            after = etree.Element(w("r"))
            if look is not None:
                after.append(etree.fromstring(etree.tostring(look)))
            after.extend(rest)
            link.addnext(after)
        if all(e.tag == w("rPr") for e in outer):
            outer.getparent().remove(outer)


def fix_pictures(root):
    """Word takes a missing distance to the text as 0, LibreOffice as an eighth of an inch."""
    for kind in ("inline", "anchor"):
        for picture in root.iter(f"{{{WP}}}{kind}"):
            for side in ("distT", "distB", "distL", "distR"):
                if side not in picture.attrib:
                    picture.set(side, "0")


def _number(element, name: str) -> float:
    try:
        return float(element.get(w(name)))
    except (AttributeError, TypeError, ValueError):
        return 0


def _cells(row):
    """Each cell of a row with its first column, its column count and whether it continues the cell above."""
    column = int(_number(row.find(f"{w('trPr')}/{w('gridBefore')}"), "val"))
    for cell in row.findall(w("tc")):
        properties = cell.find(w("tcPr"))
        span, merge = (None, None) if properties is None else (properties.find(w("gridSpan")), properties.find(w("vMerge")))
        count = int(_number(span, "val")) or 1
        yield properties, column, count, merge is not None and merge.get(w("val"), "continue") == "continue"
        column += count


def fix_grids(root, fixed_only: bool = True):
    """Copies the cell widths to the table's column list. Word goes by the first, LibreOffice by the second."""
    for table in root.iter(w("tbl")):
        layout = table.find(f"{w('tblPr')}/{w('tblLayout')}")
        if fixed_only and (layout is None or layout.get(w("type")) != "fixed"):
            continue
        grid = table.findall(f"{w('tblGrid')}/{w('gridCol')}")
        widths = {}
        rows = [list(_cells(row)) for row in table.findall(w("tr"))]
        for properties, column, count, continues in (cell for row in rows for cell in row):
            width = None if properties is None else properties.find(w("tcW"))
            if count == 1 and not continues and width is not None and width.get(w("type"), "dxa") == "dxa" and _number(width, "w"):
                widths.setdefault(column, round(_number(width, "w")))
        for column, width in widths.items():
            if column < len(grid):
                grid[column].set(w("w"), str(width))
        for properties, column, count, continues in (cell for row in rows for cell in row):
            width = None if properties is None else properties.find(w("tcW"))
            if continues and count == 1 and column in widths and width is not None:
                width.set(w("w"), str(widths[column]))
                width.set(w("type"), "dxa")


@lru_cache(maxsize=256)
def _line_height(name: str) -> float:
    """Height of a line in the font this server uses for the name, as a multiple of the text size."""
    found = subprocess.run(["fc-match", "-f", "%{file}", name], capture_output=True, text=True, timeout=10).stdout
    return sum(ImageFont.truetype(found, 1000).getmetrics()) / 1000


def fix_tight_lines(root):
    """Turns a fixed line height that's smaller than the text into a percentage.

    LibreOffice cuts accents and tails off at a fixed height, and Word doesn't.
    """
    for paragraph in root.iter(w("p")):
        spacing = paragraph.find(f"{w('pPr')}/{w('spacing')}")
        if spacing is None or spacing.get(w("lineRule")) != "exact" or next(paragraph.iter(w("drawing")), None) is not None:
            continue
        amounts = {}
        for run in paragraph.iter(w("r")):
            text = "".join(t.text or "" for t in run.iter(w("t")))
            if not text:
                continue
            size, fonts = run.find(f"{w('rPr')}/{w('sz')}"), run.find(f"{w('rPr')}/{w('rFonts')}")
            name = None if fonts is None else fonts.get(w("ascii"))
            if not name or not _number(size, "val"):
                amounts = {}  # Set by a style. Leave the paragraph alone rather than guess.
                break
            needed = _number(size, "val") * 10 * _line_height(name)
            amounts[needed] = amounts.get(needed, 0) + len(text)
        # The height most of the text needs. A lone bullet in a taller font says nothing about the other lines.
        needed = max(amounts, key=amounts.get, default=0)
        line = _number(spacing, "line")
        # Far smaller than the text means someone hid or overlapped it on purpose.
        if needed and 0.6 * needed < line < needed:
            spacing.set(w("line"), str(round(240 * line / needed)))
            spacing.set(w("lineRule"), "auto")


@lru_cache(maxsize=256)
def _font(name: str, bold: bool, italic: bool):
    style = f"{name}:weight={200 if bold else 80}:slant={100 if italic else 0}"
    found = subprocess.run(["fc-match", "-f", "%{file}", style], capture_output=True, text=True, timeout=10).stdout
    return ImageFont.truetype(found, 1000)


@lru_cache(maxsize=8192)
def letter_width(name: str, bold: bool, italic: bool, letter: str) -> float:
    """Width of a letter in the font this server uses for the name, as a multiple of the text size."""
    return _font(name, bold, italic).getlength(letter) / 1000


class Looks:
    """Finds the font and size of a run that leaves them to its styles."""

    def __init__(self, styles, theme):
        self.styles, self.default, self.normal, self.theme = {}, None, None, {}
        if styles is not None:
            self.default = styles.find(f"{w('docDefaults')}/{w('rPrDefault')}/{w('rPr')}")
            for style in styles.findall(w("style")):
                self.styles[style.get(w("styleId"))] = style
                if style.get(w("type")) == "paragraph" and style.get(w("default")) in ("1", "true"):
                    self.normal = style.get(w("styleId"))
        for kind in ("major", "minor"):
            latin = None if theme is None else theme.find(f".//{{{A}}}{kind}Font/{{{A}}}latin")
            if latin is not None:
                self.theme[kind] = latin.get("typeface")

    def _chain(self, run, paragraph):
        own, properties = run.find(w("rPr")), paragraph.find(w("pPr"))
        yield own
        for holder, tag, fallback in ((own, "rStyle", None), (properties, "pStyle", self.normal)):
            chosen = None if holder is None else holder.find(w(tag))
            name, seen = fallback if chosen is None else chosen.get(w("val")), set()
            while name in self.styles and name not in seen:
                seen.add(name)
                yield self.styles[name].find(w("rPr"))
                based = self.styles[name].find(w("basedOn"))
                name = None if based is None else based.get(w("val"))
        yield self.default

    def numbering(self, paragraph):
        """List and level of a paragraph, its own or its style's."""
        properties = paragraph.find(w("pPr"))
        chosen = None if properties is None else properties.find(w("pStyle"))
        name, places, seen = self.normal if chosen is None else chosen.get(w("val")), [properties], set()
        while name in self.styles and name not in seen:
            seen.add(name)
            places.append(self.styles[name].find(w("pPr")))
            based = self.styles[name].find(w("basedOn"))
            name = None if based is None else based.get(w("val"))
        for place in places:
            number = None if place is None else place.find(f"{w('numPr')}/{w('numId')}")
            if number is not None:
                level = place.find(f"{w('numPr')}/{w('ilvl')}")
                return number.get(w("val")), "0" if level is None else level.get(w("val"))
        return None

    def of(self, run, paragraph):
        font = size = None
        for look in self._chain(run, paragraph):
            if look is None:
                continue
            fonts = look.find(w("rFonts"))
            if font is None and fonts is not None:
                themed = fonts.get(w("asciiTheme"))
                font = self.theme.get(themed[:5]) if themed else fonts.get(w("ascii"))
            size = size or _number(look.find(w("sz")), "val") / 2
        return font or "Times New Roman", size or 10


def fix_narrow_spaces(root, looks):
    """Turns narrower spacing on a lone space into a narrower space.

    LibreOffice doesn't tighten the last character of a run, so a space with a run of its own keeps
    its full width. Files that were once a PDF are full of them, and their lines break too early.
    """
    for paragraph in root.iter(w("p")):
        for run in paragraph.iter(w("r")):
            content = [e for e in run if e.tag != w("rPr")]
            spacing, stretch = run.find(f"{w('rPr')}/{w('spacing')}"), run.find(f"{w('rPr')}/{w('w')}")
            if len(content) != 1 or content[0].tag != w("t") or content[0].text != " " or stretch is not None:
                continue
            tighter = _number(spacing, "val") / 20
            if tighter >= 0:
                continue
            font, size = looks.of(run, paragraph)
            stretch = etree.Element(w("w"))
            stretch.set(w("val"), str(max(10, round(100 + 100 * tighter / (letter_width(font, False, False, " ") * size)))))
            spacing.addnext(stretch)
            spacing.getparent().remove(spacing)


def fix_bullet_rows(root, looks, numbering):
    """Makes rows with a Symbol bullet as tall as in Word, where the bullet counts. LibreOffice leaves it out.

    An invisible character of the right height does it. It's under a point a row, but long lists add up.
    """
    if numbering is None:
        return
    abstract = {}
    for item in numbering.findall(w("abstractNum")):
        abstract[item.get(w("abstractNumId"))] = {
            level.get(w("ilvl")) for level in item.findall(w("lvl"))
            if (fonts := level.find(f"{w('rPr')}/{w('rFonts')}")) is not None and fonts.get(w("ascii")) == "Symbol"
        }
    bulleted = {}
    for item in numbering.findall(w("num")):
        kind = item.find(w("abstractNumId"))
        bulleted[item.get(w("numId"))] = abstract.get(kind.get(w("val")), set()) if kind is not None else set()
    for paragraph in root.iter(w("p")):
        number = looks.numbering(paragraph)
        first = next((r for r in paragraph.findall(w("r")) if r.find(w("t")) is not None), None)
        spacing = paragraph.find(f"{w('pPr')}/{w('spacing')}")
        exact = spacing is not None and spacing.get(w("lineRule")) == "exact"
        if number is None or first is None or exact or number[1] not in bulleted.get(number[0], ()):
            continue
        name, size = looks.of(first, paragraph)
        above, below = (v / 1000 for v in _font(name, False, False).getmetrics())
        if above >= SYMBOL_ASCENT:
            continue
        run = etree.Element(w("r"))
        look = etree.SubElement(run, w("rPr"))
        etree.SubElement(look, w("rFonts")).attrib.update({w("ascii"): name, w("hAnsi"): name, w("cs"): name})
        etree.SubElement(look, w("sz")).set(w("val"), str(round(2 * size * SYMBOL_ASCENT / above)))
        etree.SubElement(run, w("t")).text = "\u200b"
        first.addprevious(run)


def _describe_fonts(table, used):
    """Says which kind of font each name is, so a font the server lacks isn't replaced by Times."""
    known = {f.get(w("name")): f for f in table.findall(w("font"))}
    for name in used:
        font = known.get(name)
        if font is None:
            font = etree.SubElement(table, w("font"))
            font.set(w("name"), name)
        if font.find(w("family")) is None:
            family = etree.Element(w("family"))
            family.set(w("val"), "modern" if MONO.search(name) else "roman" if SERIF.search(name) and "sans" not in name.lower() else "swiss")
            before = [e for e in font if etree.QName(e).localname in ("altName", "panose1", "charset")]
            font.insert(len(before), family)


def repair(data: bytes) -> bytes:
    parser = etree.XMLParser(resolve_entities=False, no_network=True)
    out = io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(data)) as source, zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as target:
        parts, used = {}, set()
        for name in source.namelist():
            if re.fullmatch(r"word/(document|header\d*|footer\d*|footnotes|endnotes|fontTable|styles)\.xml", name):
                parts[name] = root = etree.fromstring(source.read(name), parser)
                if name in ("word/fontTable.xml", "word/styles.xml"):
                    continue
                fix_links(root)
                fix_pictures(root)
                fix_grids(root)
                fix_tight_lines(root)
                for fonts in root.iter(w("rFonts")):
                    used.update(v for k in ("ascii", "hAnsi") if (v := fonts.get(w(k))))
        theme = next((n for n in source.namelist() if re.fullmatch(r"word/theme/theme\d*\.xml", n)), None)
        numbering = etree.fromstring(source.read("word/numbering.xml"), parser) if "word/numbering.xml" in source.namelist() else None
        looks = Looks(parts.get("word/styles.xml"), etree.fromstring(source.read(theme), parser) if theme else None)
        for name, root in parts.items():
            if name not in ("word/fontTable.xml", "word/styles.xml"):
                fix_narrow_spaces(root, looks)
                fix_bullet_rows(root, looks, numbering)
        if "word/styles.xml" in parts:
            for fonts in parts["word/styles.xml"].iter(w("rFonts")):
                used.update(v for k in ("ascii", "hAnsi") if (v := fonts.get(w(k))))
        if "word/fontTable.xml" in parts:
            _describe_fonts(parts["word/fontTable.xml"], sorted(used))
        for item in source.infolist():
            content = source.read(item) if item.filename not in parts else etree.tostring(
                parts[item.filename], xml_declaration=True, encoding="UTF-8", standalone=True)
            target.writestr(item.filename, content)
    return out.getvalue()
