"""Finds bold and italic text that a PDF draws with a regular font: outlined for bold, slanted for italic."""

import pymupdf
from pymupdf import mupdf

BOLD, ITALIC = 16, 2


class _Slanted(mupdf.FzDevice2):
    """Collects where each slanted letter starts."""

    def __init__(self):
        super().__init__()
        self.use_virtual_fill_text()
        self.places = []

    def fill_text(self, _context, text, ctm, *_):
        span = text.head
        while span:
            wrapped = mupdf.FzTextSpan(span)
            inside = wrapped.m_internal
            t = inside.trm
            across = (t.a * ctm.a + t.b * ctm.c, t.a * ctm.b + t.b * ctm.d)
            up = (t.c * ctm.a + t.d * ctm.c, t.c * ctm.b + t.d * ctm.d)
            size = up[0] ** 2 + up[1] ** 2
            # How far the letters lean, compared with their height. Upright text gives 0 at any rotation.
            lean = abs(across[0] * up[0] + across[1] * up[1]) / size if size else 0
            if 0.1 < lean < 0.6:
                for i in range(inside.len):
                    item = wrapped.items(i)
                    self.places.append((item.x * ctm.a + item.y * ctm.c + ctm.e, item.x * ctm.b + item.y * ctm.d + ctm.f))
            span = inside.next


def _slanted(page):
    rotation = page.rotation
    if rotation:
        page.set_rotation(0)
    try:
        device = _Slanted()
        inner = page.this if isinstance(page.this, mupdf.FzPage) else mupdf.FzPage(page.this)
        mupdf.fz_run_page(inner, device, mupdf.FzMatrix(), mupdf.FzCookie())
        mupdf.fz_close_device(device)
        return device.places
    finally:
        if rotation:
            page.set_rotation(rotation)


def _outlined(page):
    """Letters that are filled and also outlined in the same color, which thickens them."""
    filled, places = {}, []
    for span in page.get_texttrace():
        if span["type"] == 0:
            filled.update({(c[0], c[2]): span["color"] for c in span["chars"]})
        elif span["type"] == 1 and span["linewidth"] >= 0.01 * span["size"]:
            places += [c[2] for c in span["chars"] if filled.get((c[0], c[2])) == span["color"]]
    return places


def _nearby(places):
    """Rounded positions, both ways, so tiny differences in the numbers still match."""
    return {(round(x + a, 1), round(y + b, 1)) for x, y in places for a in (-0.04, 0.04) for b in (-0.04, 0.04)}


def mark_styles(page, blocks):
    """Sets the bold and italic flags in a page's text, splitting spans where the style changes."""
    try:
        bold, italic = _nearby(_outlined(page)), _nearby(_slanted(page))
    except (SystemError, RuntimeError):
        return
    if not bold and not italic:
        return
    for block in blocks:
        for line in block.get("lines", []):
            spans = []
            for span in line["spans"]:
                last = None
                for char in span["chars"]:
                    at = (round(char["origin"][0], 1), round(char["origin"][1], 1))
                    flags = span["flags"] | (BOLD if at in bold else 0) | (ITALIC if at in italic else 0)
                    if last is not None and (flags == last or char["c"].isspace()):
                        spans[-1]["chars"].append(char)
                    else:
                        spans.append({**span, "flags": flags, "chars": [char]})
                        last = flags
                if last is None:
                    spans.append(span)
            for span in spans:
                if span.get("chars"):
                    box = pymupdf.Rect(span["chars"][0]["bbox"])
                    for char in span["chars"][1:]:
                        box |= char["bbox"]
                    span["bbox"] = tuple(box)
            line["spans"] = spans
