"""One function per tool: bytes in, (bytes, content type) out."""

import asyncio
import io
import re
import sys
import zipfile
from pathlib import Path

from . import config, pdf_worker
from .background import remove_background
from .errors import ConvertError
from .jobs import run
from .validate import check_docx, check_markdown, check_pdf

DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
VIETNAMESE = re.compile("[\u01a0\u01a1\u01af\u01b0\u1ea0-\u1ef9]")
APP_ROOT = Path(__file__).resolve().parent.parent

PDF_ERRORS = {
    pdf_worker.ENCRYPTED: (
        "encrypted",
        "This PDF is password-protected. Remove the password, then try again.",
    ),
    pdf_worker.TOO_MANY_PAGES: (
        "too_many_pages",
        f"This PDF has more than {config.MAX_PAGES} pages. Split it into smaller files first.",
    ),
    pdf_worker.SCANNED: (
        "scanned",
        "This PDF has no selectable text, so it's probably a scan. "
        "Scans need text recognition (OCR), which this tool doesn't do yet.",
    ),
    pdf_worker.DAMAGED: ("failed", "This PDF is damaged and couldn't be opened."),
}


def _result(path: Path) -> bytes:
    if not path.is_file() or path.stat().st_size == 0:
        raise ConvertError(
            "failed", "This file couldn't be converted. It may be damaged or use unusual features."
        )
    return path.read_bytes()


async def pdf_to_word(data: bytes, job: Path):
    (job / "input.pdf").write_bytes(check_pdf(data))
    target = job / "output.docx"
    code = await run(
        sys.executable, "-m", "app.pdf_worker",
        "input.pdf", target.name, str(config.MAX_PAGES),
        cwd=job, env={"PYTHONPATH": str(APP_ROOT)},
    )
    if code in PDF_ERRORS:
        raise ConvertError(*PDF_ERRORS[code])
    return _result(target), DOCX


def _font_env(docx: bytes) -> dict[str, str]:
    with zipfile.ZipFile(io.BytesIO(docx)) as archive:
        try:
            text = archive.read("word/document.xml").decode("utf-8", errors="ignore")
        except KeyError:
            return {}
    if VIETNAMESE.search(text):
        return {"FONTCONFIG_FILE": str(APP_ROOT / "fonts-no-caladea.conf")}
    return {}


async def word_to_pdf(data: bytes, job: Path):
    (job / "input.docx").write_bytes(check_docx(data))
    await run(
        "soffice", f"-env:UserInstallation=file://{job}/profile", "--headless", "--norestore",
        "--convert-to", "pdf:writer_pdf_Export", "--outdir", str(job), "input.docx",
        cwd=job, env=_font_env(data),
    )
    return _result(job / "input.pdf"), "application/pdf"


async def markdown_to_word(data: bytes, job: Path):
    (job / "input.md").write_bytes(check_markdown(data))
    target = job / "output.docx"
    await run(
        "pandoc", "--sandbox", "-f", "gfm+yaml_metadata_block", "-t", "docx",
        "-o", target.name, "input.md", cwd=job,
    )
    return await asyncio.to_thread(_add_table_borders, _result(target)), DOCX


def _add_table_borders(docx: bytes) -> bytes:
    """pandoc leaves tables without grid lines, which reads badly in Word."""
    from docx import Document
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn

    document = Document(io.BytesIO(docx))
    if not document.tables:
        return docx
    for table in document.tables:
        borders = OxmlElement("w:tblBorders")
        for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
            line = OxmlElement(f"w:{side}")
            for key, value in (("val", "single"), ("sz", "4"), ("space", "0"), ("color", "A6A6A6")):
                line.set(qn(f"w:{key}"), value)
            borders.append(line)
        properties = table._tbl.tblPr
        # The schema fixes the order of these elements; Word rejects files that break it.
        later = [qn(f"w:{n}") for n in ("shd", "tblLayout", "tblCellMar", "tblLook", "tblCaption", "tblDescription")]
        following = next((child for child in properties if child.tag in later), None)
        if following is None:
            properties.append(borders)
        else:
            following.addprevious(borders)
    out = io.BytesIO()
    document.save(out)
    return out.getvalue()


async def word_to_markdown(data: bytes, job: Path):
    (job / "input.docx").write_bytes(check_docx(data))
    target = job / "document.md"
    await run(
        "pandoc", "--sandbox", "-f", "docx", "-t", "gfm", "--wrap=none",
        "--extract-media=images", "-o", target.name, "input.docx", cwd=job,
    )
    if not target.is_file():
        _result(target)
    images = [p for p in sorted((job / "images").rglob("*")) if p.is_file()]
    if not images:
        return target.read_bytes(), "text/markdown; charset=utf-8"
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.write(target, target.name)
        for image in images:
            archive.write(image, image.relative_to(job))
    return out.getvalue(), "application/zip"


async def cut_out(data: bytes, job: Path):
    return await asyncio.to_thread(remove_background, data), "image/png"


ENGINES = {
    "pdf-to-word": pdf_to_word,
    "word-to-pdf": word_to_pdf,
    "markdown-to-word": markdown_to_word,
    "word-to-markdown": word_to_markdown,
    "remove-background": cut_out,
}
