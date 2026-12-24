"""Builds stand-ins for Word fonts from free ones: python build.py widths.json <output folder>

Each letter is stretched to the width recorded in widths.json, and line heights are copied,
so text wraps and pages break in the same places as in Word.
"""

import json
import sys
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

from measure import CHARS

ROOT = Path("/usr/share/fonts")
EM = 2048
STYLES = ["Regular", "Bold", "Italic", "Bold Italic"]
MARKS = range(0x300, 0x324)


def four(pattern, names=("Regular", "Bold", "Italic", "BoldItalic")):
    return [pattern.format(n) for n in names]


OPEN = four("truetype/open-sans/OpenSans-{}.ttf")
LIBERATION = four("truetype/liberation/LiberationSans-{}.ttf")
CARLITO = four("truetype/crosextra/Carlito-{}.ttf")
NOTO_SERIF = four("truetype/noto/NotoSerif-{}.ttf")
LATO = four("truetype/lato/Lato-{}.ttf")
GYRE = ("regular", "bold", "italic", "bolditalic")
PAGELLA = four("../texmf/fonts/opentype/public/tex-gyre/texgyrepagella-{}.otf", GYRE)
DEJAVU = ["truetype/dejavu/DejaVuSans" + s for s in (".ttf", "-Bold.ttf", "-Oblique.ttf", "-BoldOblique.ttf")]
DEJAVU_CONDENSED = [f.replace("DejaVuSans", "DejaVuSansCondensed") for f in DEJAVU]

SOURCES = {
    "Segoe UI": OPEN,
    "Tahoma": DEJAVU_CONDENSED,
    "Verdana": DEJAVU,
    "Georgia": NOTO_SERIF,
    "Trebuchet MS": OPEN,
    "Cambria": NOTO_SERIF,
    "Calibri Light": CARLITO,
    "Candara": CARLITO,
    "Corbel": CARLITO,
    "Constantia": NOTO_SERIF,
    "Consolas": four("truetype/liberation/LiberationMono-{}.ttf"),
    "Aptos": LIBERATION,
    "Aptos Narrow": LIBERATION,
    "Arial Narrow": LIBERATION,
    "Garamond": four("truetype/ebgaramond/EBGaramond12-{}.ttf", ("Regular", "Bold", "Italic")),
    "Century Gothic": four("../texmf/fonts/opentype/public/tex-gyre/texgyreadventor-{}.otf", GYRE),
    "Century Schoolbook": four("../texmf/fonts/opentype/public/tex-gyre/texgyreschola-{}.otf", GYRE),
    "Bookman Old Style": four("../texmf/fonts/opentype/public/tex-gyre/texgyrebonum-{}.otf", GYRE),
    "Book Antiqua": PAGELLA,
    "Palatino Linotype": PAGELLA,
    "Comic Sans MS": four("opentype/comic-neue/ComicNeue-{}.otf"),
    "Franklin Gothic Book": OPEN,
    "Gill Sans MT": LATO,
    "Tw Cen MT": LATO,
    "Lucida Sans Unicode": DEJAVU,
    "Rockwell": four("opentype/roboto/slab/RobotoSlab-{}.otf", ("Regular", "Bold")),
}


def advances(font):
    cmap, table, scale = font.getBestCmap(), font["hmtx"], EM / font["head"].unitsPerEm
    return {c: table[cmap[c]][0] * scale for c in cmap}


def build(family, style, path, measured, out):
    font = TTFont(ROOT / path)
    own = advances(font)
    first = TTFont(ROOT / SOURCES[family][0])
    # Bold and italic styles of free fonts can lack letters, and fontconfig then skips the whole style.
    borrowed = {c: w for c, w in advances(first).items() if c not in own}
    own = {**borrowed, **own}
    regular = dict(zip(CHARS, measured[0]["widths"]))
    data = measured[style] if style < len(measured) and measured[style] else None
    if data:
        target = dict(zip(CHARS, data["widths"]))
    else:
        # Not measured: change the regular widths as much as the free font does.
        base = advances(first)
        target = {c: regular[c] * own[c] / base[c] for c in CHARS if c in own and base.get(c)}
        data = measured[0]
    letters = [c for c in range(0x61, 0x7B)]
    average = sum(target[c] for c in letters) / sum(own[c] for c in letters)

    drawn = {c: (glyphs, name) for f in (first, font) for glyphs in [f.getGlyphSet()] for c, name in f.getBestCmap().items()}
    names, glyphs, metrics = {}, {".notdef": TTGlyphPen(None).glyph()}, {".notdef": (EM // 2, 0)}
    scales = {c: EM / (first if c in borrowed else font)["head"].unitsPerEm for c in own}
    for c in [*CHARS, *MARKS]:
        if c not in own:
            continue
        width = round(target.get(c) or own[c] * average)
        to_em = scales[c]
        stretch = to_em * (width / own[c] if own[c] else average)
        glyph_set, source_name = drawn[c]
        pen = TTGlyphPen(None)
        recording = DecomposingRecordingPen(glyph_set)
        glyph_set[source_name].draw(recording)
        curves = Cu2QuPen(pen, 1.0, reverse_direction=True) if "CFF " in font else pen
        recording.replay(TransformPen(curves, (stretch, 0, 0, to_em, 0, 0)))
        name = f"uni{c:04X}"
        names[c] = name
        glyphs[name] = pen.glyph()
        metrics[name] = width

    made = FontBuilder(EM, isTTF=True)
    made.setupGlyphOrder(list(glyphs))
    made.setupCharacterMap(names)
    made.setupGlyf(glyphs)
    glyf = made.font["glyf"]
    made.setupHorizontalMetrics({n: (w if isinstance(w, tuple) else (w, getattr(glyf[n], "xMin", 0))) for n, w in metrics.items()})
    up, down, gap, typo_up, typo_down, typo_gap, win_up, win_down = data["lines"]
    made.setupHorizontalHeader(ascent=up, descent=down, lineGap=gap)
    name = f"Metric {family}"
    made.setupNameTable({"familyName": name, "styleName": STYLES[style], "fullName": f"{name} {STYLES[style]}",
                         "psName": f"{name}-{STYLES[style]}".replace(" ", ""), "uniqueFontIdentifier": f"{name} {STYLES[style]}"})
    bold, italic = style % 2 == 1, style >= 2
    selection = (32 if bold else 0) | (1 if italic else 0) | (0 if bold or italic else 64) | (128 if data["typo"] else 0)
    made.setupOS2(version=4, sTypoAscender=typo_up, sTypoDescender=typo_down, sTypoLineGap=typo_gap, usWinAscent=win_up,
                  usWinDescent=win_down, usWeightClass=700 if bold else 400, fsSelection=selection)
    made.font["head"].macStyle = (1 if bold else 0) | (2 if italic else 0)
    made.setupPost(italicAngle=-12 if italic else 0, isFixedPitch=int(family == "Consolas"))
    made.save(out / f"{name}-{STYLES[style]}.ttf".replace(" ", ""))


def rename_source_sans(out):
    """Source Sans 3 is the newer Source Sans Pro. The letters match, but its lines are taller."""
    for style, file in zip(STYLES, ("Regular", "Bold", "It", "BoldIt")):
        font = TTFont(ROOT / f"opentype/sourcesans3/SourceSans3-{file}.otf")
        lines, os2 = font["hhea"], font["OS/2"]
        lines.ascent, lines.descent, lines.lineGap = 984, -273, 0
        os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap = 750, -250, 200
        os2.usWinAscent, os2.usWinDescent = 984, 273
        family = "Metric Source Sans Pro"
        names = {1: family, 2: style, 3: f"{family} {style}", 4: f"{family} {style}", 6: f"{family}-{style}".replace(" ", "")}
        font["name"].names = []
        for number, text in names.items():
            font["name"].setName(text, number, 3, 1, 0x409)
        font["CFF "].cff.fontNames = [names[6]]
        font.save(out / f"{names[6]}.otf")


if __name__ == "__main__":
    widths, folder = json.loads(Path(sys.argv[1]).read_text()), Path(sys.argv[2])
    folder.mkdir(parents=True, exist_ok=True)
    for family, paths in SOURCES.items():
        for style, path in enumerate(paths):
            build(family, style, path, widths[family], folder)
    rename_source_sans(folder)
