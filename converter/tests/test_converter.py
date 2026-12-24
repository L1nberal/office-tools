import asyncio
import http.server
import io
import socket
import threading
import time
import zipfile

import docx
import httpx
import pymupdf
import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

from app import config, engines, jobs, source
from app.errors import ConvertError
from app.main import app

VIETNAMESE = "Tiếng Việt có dấu: Đường phố Hà Nội"
CJK = "日本語の文書 中文文档"


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture(autouse=True)
def leaves_no_files(client):
    yield
    assert list(config.JOBS_DIR.iterdir()) == []


def png(size=(320, 240), color="red"):
    out = io.BytesIO()
    Image.new("RGB", size, color).save(out, "PNG")
    return out.getvalue()


def word(image=False):
    d = docx.Document()
    d.add_heading("Quarterly report", 1)
    d.add_paragraph(VIETNAMESE)
    d.add_paragraph(CJK)
    d.add_paragraph("First item", style="List Bullet")
    t = d.add_table(2, 2)
    for i, value in enumerate(["Name", "Total", "Alpha", "42"]):
        t.cell(i // 2, i % 2).text = value
    if image:
        d.add_picture(io.BytesIO(png()))
    out = io.BytesIO()
    d.save(out)
    return out.getvalue()


def pdf(pages=1, **save):
    d = pymupdf.open()
    for n in range(pages):
        d.new_page().insert_text((72, 72), f"Invoice number {n + 1}", fontsize=14)
    return d.tobytes(**save)


def text_of(docx_bytes):
    d = docx.Document(io.BytesIO(docx_bytes))
    cells = [c.text for t in d.tables for r in t.rows for c in r.cells]
    return "\n".join([p.text for p in d.paragraphs] + cells)


def post(client, tool, body):
    return client.post(f"/convert/{tool}", content=body)


def error(response):
    assert response.json()["message"]
    return response.status_code, response.json()["code"]


def test_word_to_pdf_keeps_text(client):
    r = post(client, "word-to-pdf", word(image=True))
    assert r.status_code == 200, r.text
    with pymupdf.open(stream=r.content) as d:
        text = "".join(p.get_text() for p in d)
        assert len(d[0].get_images()) == 1
    for expected in ("Quarterly report", VIETNAMESE, "日本語", "中文文档", "42"):
        assert expected in text


def test_pdf_to_word_keeps_text(client):
    source = post(client, "word-to-pdf", word()).content
    r = post(client, "pdf-to-word", source)
    assert r.status_code == 200, r.text
    text = text_of(r.content)
    for expected in ("Quarterly report", VIETNAMESE, "日本語", "42"):
        assert expected in text


def test_markdown_to_word(client):
    md = f"# Title\n\n{VIETNAMESE} **bold**\n\n{CJK}\n\n| A | B |\n|---|---|\n| x | 42 |\n\n- [x] done\n\n```py\nprint(1)\n```\n\n![gone](http://example.com/a.png) ![local](/etc/passwd)\n"
    r = post(client, "markdown-to-word", md.encode())
    assert r.status_code == 200, r.text
    d = docx.Document(io.BytesIO(r.content))
    assert d.paragraphs[0].style.name == "Heading 1"
    assert "tblBorders" in d.tables[0]._tbl.xml
    text = text_of(r.content)
    assert VIETNAMESE in text and CJK in text and "42" in text and "print(1)" in text
    assert "root:" not in text
    assert any(run.bold for p in d.paragraphs for run in p.runs)


def test_markdown_output_opens_in_libreoffice(client):
    made = post(client, "markdown-to-word", b"# T\n\n| A |\n|---|\n| 42 |\n").content
    r = post(client, "word-to-pdf", made)
    with pymupdf.open(stream=r.content) as d:
        assert "42" in d[0].get_text()


def test_word_to_markdown(client):
    r = post(client, "word-to-markdown", word())
    assert r.headers["content-type"].startswith("text/markdown")
    assert "# Quarterly report" in r.text and VIETNAMESE in r.text and "- First item" in r.text
    assert "42" in r.text


def test_word_to_markdown_with_images_is_a_zip(client):
    r = post(client, "word-to-markdown", word(image=True))
    assert r.headers["content-type"] == "application/zip"
    z = zipfile.ZipFile(io.BytesIO(r.content))
    images = [n for n in z.namelist() if n.startswith("images/")]
    assert len(images) == 1
    assert images[0] in z.read("document.md").decode()


def test_remove_background(client):
    image = Image.new("RGB", (600, 400), (225, 230, 235))
    draw = ImageDraw.Draw(image)
    draw.ellipse((200, 100, 400, 300), fill=(190, 40, 30))
    exif = Image.Exif()
    exif[0x0112] = 6  # stored sideways, as phones do
    out = io.BytesIO()
    image.save(out, "JPEG", exif=exif)
    r = post(client, "remove-background", out.getvalue())
    assert r.status_code == 200, r.text
    result = Image.open(io.BytesIO(r.content))
    assert result.mode == "RGBA" and result.size == (400, 600)
    alpha = result.getchannel("A")
    assert alpha.getpixel((200, 300)) > 200
    assert alpha.getpixel((10, 10)) < 30


def test_large_images_are_scaled_down(client, monkeypatch):
    monkeypatch.setattr(config, "MAX_PIXELS", 10_000)
    r = post(client, "remove-background", png((400, 400)))
    result = Image.open(io.BytesIO(r.content))
    assert result.width * result.height <= 10_000


def test_pdf_errors(client, monkeypatch):
    locked = pdf(encryption=pymupdf.PDF_ENCRYPT_AES_256, user_pw="x", owner_pw="y")
    assert error(post(client, "pdf-to-word", locked)) == (422, "encrypted")
    d = pymupdf.open()
    d.new_page().insert_image((0, 0, 200, 200), stream=png())
    assert error(post(client, "pdf-to-word", d.tobytes())) == (422, "scanned")
    monkeypatch.setattr(config, "MAX_PAGES", 2)
    assert error(post(client, "pdf-to-word", pdf(3))) == (422, "too_many_pages")
    assert error(post(client, "pdf-to-word", b"%PDF-1.7 rubbish"))[0] == 422


@pytest.mark.parametrize("tool", list(engines.ENGINES))
def test_wrong_or_empty_file(client, tool):
    assert error(post(client, tool, b"\x7fELF\x00\x01\x02")) == (415, "unsupported_type")
    assert error(post(client, tool, b"")) == (415, "unsupported_type")


def test_old_and_locked_word_files(client):
    ole = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1" + b"\0" * 512
    assert error(post(client, "word-to-pdf", ole)) == (415, "legacy_doc")
    locked = ole + "EncryptedPackage".encode("utf-16-le")
    assert error(post(client, "word-to-pdf", locked)) == (422, "encrypted")


def test_heic_has_its_own_message(client):
    r = post(client, "remove-background", b"\0\0\0\x18ftypheic" + b"\0" * 50)
    assert "HEIC" in r.json()["message"]


def test_too_large_and_zip_bomb(client, monkeypatch):
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", "x")
        z.writestr("word/document.xml", b"0" * 301 * 1024 * 1024)
    assert error(post(client, "word-to-pdf", out.getvalue())) == (413, "too_large")
    monkeypatch.setattr(config, "MAX_BYTES", 1024 * 1024)
    assert error(post(client, "word-to-pdf", b"x" * 1024 * 1025)) == (413, "too_large")


def test_unknown_tool(client):
    assert post(client, "nope", b"x").status_code == 404


def test_timeout_kills_children(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "TIMEOUT", 1)
    marker = tmp_path / "survived"

    async def go():
        with pytest.raises(ConvertError) as caught:
            await jobs.run("sh", "-c", f"(sleep 2; touch {marker}) & wait", cwd=tmp_path)
        assert caught.value.code == "timeout"

    asyncio.run(go())
    time.sleep(1.5)
    assert not marker.exists()


def test_many_at_once_end_in_busy_not_a_crash(client):
    async def go():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://t", timeout=120) as c:
            return await asyncio.gather(
                *(c.post("/convert/markdown-to-word", content=b"# hi") for _ in range(16))
            )

    from app import main

    main.slots = jobs.Slots(2, 8, 45)
    codes = [r.status_code for r in asyncio.run(go())]
    main.slots = jobs.Slots(2, 8, 45)
    assert codes.count(200) == 10 and codes.count(503) == 6


@pytest.mark.parametrize("font,expected", [("Cambria", None), ("Aptos", "Carlito"), ("Calibri", "Carlito")])
def test_vietnamese_in_common_word_fonts(client, font, expected):
    d = docx.Document()
    d.add_paragraph().add_run(VIETNAMESE).font.name = font
    out = io.BytesIO()
    d.save(out)
    with pymupdf.open(stream=post(client, "word-to-pdf", out.getvalue()).content) as p:
        assert VIETNAMESE in p[0].get_text()
        fonts = {f[3] for f in p[0].get_fonts()}
        assert len(fonts) == 1
        assert expected is None or expected in fonts.pop()


def test_list_after_a_table_stays_out_of_tables(client):
    d = docx.Document()
    d.add_paragraph("Intro line that is reasonably long, so the page has a normal text width.")
    t = d.add_table(2, 3, style="Table Grid")
    for i in range(6):
        t.cell(i // 3, i % 3).text = f"cell {i}"
    d.add_paragraph("Next step", style="List Number")
    d.add_paragraph("Second step", style="List Number")
    out = io.BytesIO()
    d.save(out)
    made = post(client, "pdf-to-word", post(client, "word-to-pdf", out.getvalue()).content)
    result = docx.Document(io.BytesIO(made.content))
    assert len(result.tables) == 1
    assert "Second step" in "\n".join(p.text for p in result.paragraphs)


@pytest.fixture
def web_server():
    hits = []

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            hits.append(self.path)
            body = png()
            self.send_response(200)
            self.send_header("Content-Type", "image/png")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        do_HEAD = do_OPTIONS = do_PROPFIND = do_GET

        def log_message(self, *args):
            pass

    server = http.server.ThreadingHTTPServer(("0.0.0.0", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://{socket.gethostname()}:{server.server_port}", hits
    server.shutdown()


def test_documents_cannot_make_us_fetch_addresses(client, web_server):
    base, hits = web_server
    source = zipfile.ZipFile(io.BytesIO(word(image=True)))
    out = io.BytesIO()
    field = (
        '<w:p><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> '
        f'INCLUDEPICTURE "{base}/field.png" \\d </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>'
        '<w:r><w:t>x</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>'
    )
    with zipfile.ZipFile(out, "w") as target:
        for name in source.namelist():
            data = source.read(name)
            if name == "word/document.xml":
                data = data.replace(b"r:embed=", b"r:link=").replace(b"<w:body>", b"<w:body>" + field.encode())
            if name == "word/_rels/document.xml.rels":
                data = data.replace(b'Target="media/image1.png"', f'Target="{base}/linked.png" TargetMode="External"'.encode())
            target.writestr(name, data)
    r = post(client, "word-to-pdf", out.getvalue())
    assert hits == []
    assert r.status_code == 200
    with pymupdf.open(stream=r.content) as d:
        assert "Quarterly report" in d[0].get_text()
    post(client, "word-to-markdown", out.getvalue())
    post(client, "markdown-to-word", f"![a]({base}/md.png) <img src='{base}/html.png'>".encode())
    assert hits == []


def test_web_links_survive_in_pdfs(client):
    made = post(client, "markdown-to-word", b"[site](https://example.com/page)").content
    with pymupdf.open(stream=post(client, "word-to-pdf", made).content) as d:
        assert [link["uri"] for link in d[0].get_links()] == ["https://example.com/page"]


def test_reads_files_from_storage(client, web_server, monkeypatch):
    base, hits = web_server
    convert = lambda url: client.post("/convert/remove-background", headers={"X-Source-Url": url})
    assert error(convert(f"{base}/a.png")) == (400, "bad_upload")
    for url in ("https://evil.com/.blob.vercel-storage.com", "http://x.blob.vercel-storage.com/a", "file:///etc/passwd"):
        assert error(convert(url)) == (400, "bad_upload")
    assert hits == []
    monkeypatch.setattr(source, "HOST_SUFFIX", socket.gethostname())
    monkeypatch.setattr(source, "SCHEME", "http")
    monkeypatch.setitem(engines.ENGINES, "remove-background", engines.word_to_pdf)
    # The stand-in serves a PNG, so reaching the Word check proves that the download worked.
    assert error(convert(f"{base}/a.png")) == (415, "unsupported_type")
    assert hits == ["/a.png"]
    monkeypatch.setattr(config, "MAX_BYTES", 10)
    assert error(convert(f"{base}/a.png")) == (413, "too_large")
