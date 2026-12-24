"""Runs in its own process so a hung or crashing PDF can be killed.

Usage: python -m app.pdf_worker input.pdf output.docx max_pages
"""

import logging
import sys

ENCRYPTED, TOO_MANY_PAGES, SCANNED, DAMAGED = 10, 11, 12, 13


def main(source: str, target: str, max_pages: int) -> int:
    import pymupdf

    try:
        doc = pymupdf.open(source, filetype="pdf")
    except Exception:
        return DAMAGED
    with doc:
        if doc.needs_pass:
            return ENCRYPTED
        if doc.page_count == 0:
            return DAMAGED
        if doc.page_count > max_pages:
            return TOO_MANY_PAGES
        if not any(page.get_text().strip() for page in doc):
            return SCANNED

    from pdf2docx import Converter

    logging.disable(logging.CRITICAL)
    converter = Converter(source)
    try:
        # Guessing at tables without borders squeezes nearby lists into narrow cells.
        converter.convert(target, parse_stream_table=False)
    finally:
        converter.close()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1], sys.argv[2], int(sys.argv[3])))
