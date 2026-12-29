"""Works out how a paragraph in a PDF was set: justified, hanging after a number, or tightened to fit.

pdf2docx takes the wide spaces of justified text for tabs, and the tab after a number for a space.
"""

import re

from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls
from docx.shared import Pt
from pdf2docx.common.share import TextAlignment
from pdf2docx.text.Char import Char
from pdf2docx.text.TextSpan import TextSpan

from .docx_repair import letter_width

LABEL = re.compile(r"(?:[•▪■◦●○➢❖✓□☐☑\uf000-\uf0ff–*o-]|\(?(?:\d{1,3}(?:\.\d{1,3}){0,4}|[ivxIVX]{1,5}|[a-zA-Zđ])[.)]?)$")
EVEN = 2.0  # Points the ends of rows may differ by and still count as lined up.
SPARE = 0.7  # Points of extra width, because Word and LibreOffice round widths differently.


def letters(row):
    """Every character of a row with the span it belongs to, from left to right."""
    return [(char, span) for line in row for span in line.spans for char in getattr(span, "chars", []) if char.c]


def ends(row):
    """Left and right end of a row's text, without the spaces around it."""
    seen = [char.bbox for char, _ in letters(row) if not char.c.isspace()]
    return (seen[0][0], seen[-1][2]) if seen else (row[0].bbox[0], row[-1].bbox[2])


def _only_text(rows) -> bool:
    return all(isinstance(span, TextSpan) for row in rows for line in row for span in line.spans)


def _find_label(row, body):
    """A number or bullet at the start of a row: (its last character, where the text after it starts).

    `body` is where the paragraph's other rows start, or None when there are none.
    """
    row = letters(row)
    first = next((i for i, (char, _) in enumerate(row) if not char.c.isspace()), None)
    if first is None:
        return None
    last = first
    while last + 1 < len(row) and not row[last][0].c[-1].isspace() and not row[last + 1][0].c.isspace() \
            and row[last + 1][0].bbox[0] - row[last][0].bbox[2] <= 0.2 * row[last][1].size:
        last += 1
    if not LABEL.match("".join(char.c for char, _ in row[first:last + 1]).strip()):
        return None
    after = next((i for i in range(last + 1, len(row)) if not row[i][0].c.isspace()), None)
    if after is None:
        return None
    start = row[after][0].bbox[0]
    gap, size = start - row[last][0].bbox[2], row[after][1].size
    lines_up = body is not None and abs(start - body) <= 3 and gap > 0.1 * size
    return (last, after, start) if lines_up or gap > 0.6 * size else None


def _put_tab(row, last: int, after: int):
    """Replaces whatever is between a label and its text with one tab."""
    row = letters(row)
    row[last][0].c = row[last][0].c.rstrip()
    for char, _ in row[last + 1:after]:
        char.c = ""
    if after > last + 1:
        row[last + 1][0].c = "\t"
    else:
        end, span = row[last]
        box = (end.bbox[2], end.bbox[1], end.bbox[2], end.bbox[3])
        span.chars.insert(next(i for i, char in enumerate(span.chars) if char is end) + 1, Char({"c": "\t", "bbox": box}))


def _join(text):
    """Puts back spaces that went missing, which happens around wide gaps in justified text."""
    for (a, span), (b, _) in zip(text, text[1:]):
        if not a.c.isspace() and not b.c.isspace() and b.bbox[0] - a.bbox[2] > 0.2 * span.size:
            x0, y0, x1, y1 = a.bbox
            at = next(i for i, char in enumerate(span.chars) if char is a)
            span.chars.insert(at + 1, Char({"c": " ", "bbox": (x1, y0, x1, y1)}))


def _first_word(row) -> float:
    """Width of a space and the first word of a row."""
    text = letters(row)
    word = []
    for char, span in text:
        if char.c.isspace():
            if word:
                break
            continue
        word.append((char, span))
    return word[-1][0].bbox[2] - word[0][0].bbox[0] + 0.25 * word[0][1].size if word else 0


def _widest_gap(text) -> float:
    """The widest space between characters, as a multiple of the text size."""
    widest, before = 0, None
    for char, span in text:
        if char.c.isspace():
            continue
        if before is not None:
            widest = max(widest, (char.bbox[0] - before) / span.size)
        before = char.bbox[2]
    return widest


def _natural_width(text, font_name) -> float:
    return sum(
        letter_width(font_name(span.font), bool(span.flags & 16), bool(span.flags & 2), char.c) * span.size
        for char, span in text
    )


def _is_stretched(text, room: float, font_name) -> bool:
    """Whether a row was spread out or squeezed to end at the edge. `room` is what's left to the layout's edge."""
    while text and text[-1][0].c.isspace():
        text = text[:-1]
    if not text or room <= EVEN:
        return bool(text)
    width = text[-1][0].bbox[2] - text[0][0].bbox[0]
    stretch = width / max(_natural_width(text, font_name), 1) - 1
    gaps, before = [], None
    for char, span in text:
        if not char.c.isspace():
            if before is not None and before[1]:
                gaps.append((char.bbox[0] - before[0]) / span.size)
            before = (char.bbox[2], False)
        elif before is not None:
            before = (before[0], True)
    return room <= 6 and abs(stretch) > 0.005 or stretch > 0.03 and len(gaps) > 3 and max(gaps) - min(gaps) < 0.25


def set_paragraph(block, box, font_name) -> bool:
    """Sets alignment and indents of justified and numbered paragraphs. Leaves all others alone."""
    rows = block.lines.group_by_physical_rows()
    for row in rows:
        row.sort_in_line_order()
    if not block.is_horizontal_text or not _only_text(rows) or not letters(rows[0]):
        return False
    for line in block.lines:
        _join(letters([line]))
    edges = [ends(row) for row in rows]
    body = min((x0 for x0, _ in edges[1:]), default=None)
    label = _find_label(rows[0], body)
    start = label[2] if label else edges[0][0]

    left_even = all(abs(x0 - body) <= EVEN for x0, _ in edges[1:])
    right = max(x1 for _, x1 in edges)
    reaching = sum(right - x1 <= EVEN for _, x1 in edges[:-1])
    if len(rows) == 1:
        justified = False
    elif len(rows) == 2:
        edge = getattr(block, "edge", None)
        room = box[2] - right if edge is None else min(box[2] - right, abs(edge - right))
        justified = right - edges[0][1] <= EVEN and edges[1][0] - start <= EVEN and _is_stretched(
            letters(rows[0])[label[1] if label else 0:], room, font_name)
    else:
        justified = reaching >= 0.75 * (len(rows) - 1) and left_even
    if label and body is not None and 3 < start - body < 2 * letters(rows[0])[0][1].size and edges[0][0] < body - 3:
        start = body  # Spaces typed after the tab.
    if label and body is not None and abs(start - body) > 3:
        label = None  # The number is part of the text, such as a year.
        start = edges[0][0]
    if not justified:
        indent = 0 if body is None else start - body
        plain = len(rows) > 1 and left_even and (abs(indent) <= EVEN or len(rows) > 2 and 0 < indent < 50)
        if not (left_even if label else plain):
            return False
    stretched = 4 if justified else 1.2
    first = letters(rows[0])[label[1]:] if label else letters(rows[0])
    if max(_widest_gap(text) for text in (first, *map(letters, rows[1:]))) > stretched:
        return False  # Real tabs, such as between a label and its value.

    body = start if body is None else body
    if label:
        _put_tab(rows[0], label[0], label[1])
        block.first_line_space = edges[0][0] - body
        block.tab_stops = [body - edges[0][0]]
    else:
        block.first_line_space = start - body
        block.tab_stops = []
    for row in rows:
        _join(letters(row))
    block.alignment = TextAlignment.JUSTIFY if justified else TextAlignment.LEFT
    block.left_space = max(min(edges[0][0], body) - box[0], 0)
    block.right_space = max(box[2] - right, 0) if len(rows) > 1 else 0
    for line in block.lines:
        line.tab_stop = line.line_break = 0
    block.slack = SPARE
    if not justified and len(rows) > 1:
        # Where the first word of the next row would fit on this one. The edge has to stay left of all of those.
        limits = [x1 + _first_word(below) for (_, x1), below in zip(edges, rows[1:])]
        for row, limit in zip(rows, limits):
            row[-1].line_break = int(limit <= right + 0.5)  # It fitted, so this row was ended on purpose.
        block.slack = min([(limit - right) / 2 for limit in limits if limit > right + 0.5] + [2.0])
    block.placed = (body, right)
    return True


def fit_rows(block, font_name):
    """Squeezes rows that were squeezed to fit, so they don't break earlier than in the PDF."""
    body, right = block.placed
    rows = block.lines.group_by_physical_rows()
    for number, row in enumerate(rows):
        row.sort_in_line_order()
        text = letters(row)
        tab = next((i for i, (char, _) in enumerate(text) if char.c == "\t"), None) if number == 0 else None
        x = body if number or tab is not None else ends(row)[0]
        text = text[tab + 1:] if tab is not None else text
        while text and text[-1][0].c.isspace():
            text = text[:-1]
        if not text:
            continue
        natural = _natural_width(text, font_name)
        over = natural - (right - x)
        by = 0
        if 0 < over < 0.08 * natural:
            by = -(int(over / len(text) * 20) + 1)
        elif number == len(rows) - 1 and block.alignment == TextAlignment.JUSTIFY and right - ends(row)[1] <= 2 * EVEN:
            # The paragraph goes on overleaf. Word doesn't stretch the last row of a paragraph.
            by = min(int(-over / len(text) * 20), 6)
        if by:
            for span in {id(span): span for _, span in text}.values():
                span.spread = by


def write_spacing(run, by: int):
    later = ("w:w", "w:kern", "w:position", "w:sz", "w:szCs", "w:highlight", "w:u", "w:effect", "w:bdr", "w:shd",
             "w:fitText", "w:vertAlign", "w:rtl", "w:cs", "w:em", "w:lang", "w:eastAsianLayout", "w:specVanish", "w:oMath")
    run.get_or_add_rPr().insert_element_before(parse_xml(f'<w:spacing {nsdecls("w")} w:val="{by}"/>'), *later)


def set_right_edge(paragraph, block):
    if len(block.lines.group_by_physical_rows()) > 1:
        paragraph.paragraph_format.right_indent = Pt(block.right_space - block.slack)
