"""Checks a file by its content before any converter touches it."""

import io
import zipfile

from .errors import ConvertError

OLE_MAGIC = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"
MAX_UNZIPPED = 300 * 1024 * 1024
MAX_ENTRIES = 5000


def unsupported(message: str) -> ConvertError:
    return ConvertError("unsupported_type", message, 415)


def check_pdf(data: bytes) -> bytes:
    if b"%PDF-" not in data[:1024]:
        raise unsupported("That isn't a PDF file. Choose a file ending in .pdf.")
    return data


def check_docx(data: bytes) -> bytes:
    if data.startswith(OLE_MAGIC):
        if "EncryptedPackage".encode("utf-16-le") in data:
            raise ConvertError(
                "encrypted",
                "This document is password-protected. Remove the password in Word, then try again.",
            )
        raise ConvertError(
            "legacy_doc",
            "This is an older .doc file. Open it in Word, save it as .docx, then try again.",
            415,
        )
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            entries = archive.infolist()
    except zipfile.BadZipFile:
        raise unsupported("That isn't a Word document. Choose a file ending in .docx.") from None
    if not any(e.filename == "[Content_Types].xml" for e in entries) or not any(
        e.filename.startswith("word/") for e in entries
    ):
        raise unsupported("That isn't a Word document. Choose a file ending in .docx.")
    if len(entries) > MAX_ENTRIES or sum(e.file_size for e in entries) > MAX_UNZIPPED:
        raise ConvertError("too_large", "This document is too large once unpacked.", 413)
    return data


def check_markdown(data: bytes) -> bytes:
    """Returns the text as UTF-8."""
    if data[:2] in (b"\xff\xfe", b"\xfe\xff"):
        try:
            return data.decode("utf-16").encode()
        except UnicodeError:
            raise unsupported("This file isn't readable text.") from None
    if b"\0" in data:
        raise unsupported("That isn't a text file. Choose a file ending in .md.")
    try:
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = data.decode("cp1252", errors="replace")
    if not text.strip():
        raise unsupported("There's no text to convert.")
    return text.encode()
