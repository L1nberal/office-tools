"""Records the letter widths and line heights of common Word fonts, as numbers only.

Run once on a computer that has the fonts: python measure.py widths.json <font folder>...
build.py then gives free fonts the same measurements, so lines break where Word breaks them.
"""

import json
import sys
from pathlib import Path

from fontTools.ttLib import TTFont

RANGES = [(0x20, 0x17F), (0x192, 0x192), (0x1A0, 0x1A1), (0x1AF, 0x1B0), (0x370, 0x3FF), (0x400, 0x45F),
          (0x1EA0, 0x1EF9), (0x2010, 0x2026), (0x2030, 0x203A), (0x20AB, 0x20AC), (0x2122, 0x2122), (0x2212, 0x2212)]
CHARS = [c for a, b in RANGES for c in range(a, b + 1)]

# Regular, bold, italic, bold italic.
FILES = {
    "Segoe UI": ["seguisym.ttf"],
    "Tahoma": ["tahoma.ttf", "tahomabd.ttf"],
    "Verdana": ["Verdana.ttf", "Verdana Bold.ttf", "Verdana Italic.ttf", "Verdana Bold Italic.ttf"],
    "Georgia": ["Georgia.ttf", "Georgia Bold.ttf", "Georgia Italic.ttf", "Georgia Bold Italic.ttf"],
    "Trebuchet MS": ["Trebuchet MS.ttf", "Trebuchet MS Bold.ttf", "Trebuchet MS Italic.ttf", "Trebuchet MS Bold Italic.ttf"],
    "Cambria": ["Cambria.ttc", "Cambriab.ttf", "Cambriai.ttf", "Cambriaz.ttf"],
    "Calibri Light": ["calibril.ttf", None, "calibrili.ttf"],
    "Candara": ["Candara.ttf", "Candarab.ttf", "Candarai.ttf", "Candaraz.ttf"],
    "Corbel": ["Corbel.ttf", "Corbelb.ttf", "Corbeli.ttf", "Corbelz.ttf"],
    "Constantia": ["Constan.ttf", "Constanb.ttf", "Constani.ttf", "Constanz.ttf"],
    "Consolas": ["Consola.ttf", "Consolab.ttf", "Consolai.ttf", "Consolaz.ttf"],
    "Aptos": ["Aptos.ttf", "Aptos-Bold.ttf", "Aptos-Italic.ttf", "Aptos-Bold-Italic.ttf"],
    "Aptos Narrow": ["Aptos-Narrow.ttf", "Aptos-Narrow-Bold.ttf", "Aptos-Narrow-Italic.ttf", "Aptos-Narrow-Bold-Italic.ttf"],
    "Arial Narrow": ["Arial Narrow.ttf", "Arial Narrow Bold.ttf", "Arial Narrow Italic.ttf", "Arial Narrow Bold Italic.ttf"],
    "Garamond": ["GARA.ttf", "GARABD.ttf", "GARAIT.ttf", "GARABDIT.ttf"],
    "Century Gothic": ["Century Gothic.ttf", "Century Gothic Bold.ttf", "Century Gothic Italic.ttf", "Century Gothic Bold Italic.ttf"],
    "Century Schoolbook": ["Century Schoolbook.ttf", "Century Schoolbook Bold.ttf", "Century Schoolbook Italic.ttf", "Century Schoolbook Bold Italic.ttf"],
    "Bookman Old Style": ["Bookman Old Style.ttf", "Bookman Old Style Bold.ttf", "Bookman Old Style Italic.ttf", "Bookman Old Style Bold Italic.ttf"],
    "Book Antiqua": ["Book Antiqua.ttf", "Book Antiqua Bold.ttf", "Book Antiqua Italic.ttf", "Book Antiqua Bold Italic.ttf"],
    "Palatino Linotype": ["pala.ttf", "palab.ttf", "palai.ttf", "palabi.ttf"],
    "Comic Sans MS": ["Comic Sans MS.ttf", "Comic Sans MS Bold.ttf"],
    "Franklin Gothic Book": ["Franklin Gothic Book.ttf", None, "Franklin Gothic Book Italic.ttf"],
    "Gill Sans MT": ["Gill Sans MT.ttf", "Gill Sans MT Bold.ttf", "Gill Sans MT Italic.ttf", "Gill Sans MT Bold Italic.ttf"],
    "Tw Cen MT": ["Tw Cen MT.ttf", "Tw Cen MT Bold.ttf", "Tw Cen MT Italic.ttf", "Tw Cen MT Bold Italic.ttf"],
    "Lucida Sans Unicode": ["Lucida Sans Unicode.ttf"],
    "Rockwell": ["Rockwell.ttf", "Rockwell Bold.ttf", "Rockwell Italic.ttf", "Rockwell Bold Italic.ttf"],
}


def measure(path: Path):
    font = TTFont(path, fontNumber=0)
    cmap, widths, scale = font.getBestCmap(), font["hmtx"], 2048 / font["head"].unitsPerEm
    hhea, os2 = font["hhea"], font["OS/2"]
    lines = [hhea.ascent, hhea.descent, hhea.lineGap, os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap,
             os2.usWinAscent, os2.usWinDescent]
    return {
        "lines": [round(v * scale) for v in lines],
        "typo": bool(os2.fsSelection & 128),
        # Same order as CHARS; 0 means the font has no such letter.
        "widths": [round(widths[cmap[c]][0] * scale) if c in cmap else 0 for c in CHARS],
    }


if __name__ == "__main__":
    found = {p.name: p for folder in sys.argv[2:] for p in Path(folder).rglob("*") if p.suffix.lower() in (".ttf", ".ttc")}
    result = {}
    for family, files in FILES.items():
        missing = [f for f in files if f and f not in found]
        if missing:
            print("missing", family, missing)
        result[family] = [measure(found[f]) if f in found else None for f in files]
    Path(sys.argv[1]).write_text(json.dumps(result, separators=(",", ":")))
