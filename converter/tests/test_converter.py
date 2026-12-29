import asyncio
import http.server
import io
import re
import socket
import threading
import time
import zipfile

import docx
import docx.enum.text
import docx.shared
import httpx
import numpy as np
import pymupdf
import pytest
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

from app import background, config, engines, jobs, source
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


def test_background_keeps_half_certain_subjects_solid():
    mask = np.zeros((1024, 1024), dtype=np.float32)
    mask[200:800, 200:500] = 0.3  # The model saw it, but wasn't sure.
    mask[300:320, 300:320] = 0.06  # A gap in what it saw.
    mask[200:800, 600:900] = 1
    mask[400:600, 700:800] = 0  # A real hole, such as the inside of a handle.
    mask[200:800, 900:912] = np.linspace(1, 0, 12)  # A soft edge.
    alpha = np.asarray(background._solidify(mask))
    assert alpha[220:780, 220:480].min() >= 250
    assert alpha[220:780, 620:680].min() >= 250
    assert alpha[420:580, 720:780].max() == 0
    assert alpha[:150].max() == 0 and alpha[:, 950:].max() == 0
    assert 40 < alpha[500, 908] < 200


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


@pytest.mark.parametrize(
    "font,expected",
    [("Cambria", "MetricCambria"), ("Aptos", "MetricAptos"), ("Calibri", "Carlito"), ("Segoe UI", "MetricSegoeUI"),
     ("Tahoma", "MetricTahoma"), ("Some Unknown Font", "LiberationSans")],
)
def test_vietnamese_in_common_word_fonts(client, font, expected):
    d = docx.Document()
    d.add_paragraph().add_run(VIETNAMESE).font.name = font
    out = io.BytesIO()
    d.save(out)
    with pymupdf.open(stream=post(client, "word-to-pdf", out.getvalue()).content) as p:
        assert VIETNAMESE in p[0].get_text()
        fonts = {f[3] for f in p[0].get_fonts()}
        assert len(fonts) == 1
        assert expected in fonts.pop()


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
    html = f"<img src='{base}/html.png'>\n\n<iframe src='{base}/frame.html'></iframe>\n\n<div><img src='{base}/b.png'></div>"
    assert post(client, "markdown-to-word", f"![a]({base}/md.png) {html}".encode()).status_code == 200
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


def to_docx(client, document):
    return docx.Document(io.BytesIO(post(client, "pdf-to-word", document.tobytes()).content))


def test_pdf_lines_and_boxes_survive(client):
    d = pymupdf.open()
    page = d.new_page()
    page.insert_text((72, 100), "EXPERIENCE", fontsize=13)
    page.draw_line((72, 106), (520, 106), color=(0, 0, 1), width=1.5)
    page.insert_text((72, 140), "Some text below the rule.")
    page.draw_rect((72, 300, 300, 301), color=None, fill=(0, 0.5, 0))
    page.draw_rect((72, 400, 300, 460), color=None, fill=(1, 0.8, 0))
    page.draw_line((400, 200), (400, 500.2), color=(1, 0, 0), width=1)
    xml = to_docx(client, d).element.xml
    assert "<w:pBdr>" in xml and "0000FF" in xml
    for color in ("007F00", "FFCC00", "FF0000"):
        assert color in xml or color.replace("7F", "80") in xml
    assert xml.count("<wps:wsp>") == 3


def test_pdf_forms_bullets_and_fonts(client):
    d = docx.Document()
    for label in ("Name", "Born", "Address"):
        d.add_paragraph(f"{label}: " + "." * 100)
    d.add_paragraph("First point", style="List Bullet")
    d.add_paragraph("Second point", style="List Bullet")
    d.add_paragraph().add_run("Signed").font.name = "Times New Roman"
    row = d.add_table(1, 2).rows[0]
    row.cells[0].text, row.cells[1].text = "DIRECTOR\n(Sign here please)", "APPLICANT\n(Sign here please)"
    out = io.BytesIO()
    d.save(out)
    made = post(client, "pdf-to-word", post(client, "word-to-pdf", out.getvalue()).content).content
    result = docx.Document(io.BytesIO(made))
    lines = [p.text for p in result.paragraphs]
    assert all(any(t.startswith(f"{label}:") for t in lines) for label in ("Name", "Born", "Address"))
    assert sum(t.startswith("•") for t in lines) == 2
    assert 'w:ascii="Times New Roman"' in result.element.xml and "Liberation" not in result.element.xml
    with pymupdf.open(stream=post(client, "word-to-pdf", made).content) as p:
        assert len(p) == 1
        places = {w[4]: w for w in p[0].get_text("words")}
        assert abs(places["DIRECTOR"][1] - places["APPLICANT"][1]) < 2


def test_unreadable_pdf_pages_become_pictures(client, monkeypatch, tmp_path):
    from pdf2docx.page.Page import Page

    from app import pdf_layout

    write, calls = Page.make_docx, []

    def fail_once(self, document):
        calls.append(1)
        if len(calls) == 2:
            document.add_paragraph("half written")
            raise RuntimeError
        write(self, document)

    monkeypatch.setattr(Page, "make_docx", fail_once)
    source = tmp_path / "in.pdf"
    source.write_bytes(pdf(pages=3))
    pdf_layout.convert(str(source), str(tmp_path / "out.docx"))
    result = docx.Document(tmp_path / "out.docx")
    # Anchored to the page: Word hides a picture in the text when a section ends right after it.
    pictures = result.element.body.xpath(".//wp:anchor")
    assert len(pictures) == 1 and not result.inline_shapes
    assert pictures[0].xpath("./wp:positionV[@relativeFrom='page']/wp:posOffset")[0].text == "0"
    assert "half written" not in "\n".join(p.text for p in result.paragraphs)


def test_equations_and_emoji_reach_the_pdf(client):
    made = post(client, "markdown-to-word", "Sum $a^2 + b^2$ and 😀 done".encode()).content
    with pymupdf.open(stream=post(client, "word-to-pdf", made).content) as d:
        text = d[0].get_text()
        assert "a" in text.split("Sum")[1].split("and")[0]
        assert any("Emoji" in f[3] for f in d[0].get_fonts())


def test_html_inside_markdown(client):
    md = b"one<br>two H<sub>2</sub>O <u>line</u> <b>open\n\n<table><tr><td>cell</td></tr></table>\n"
    d = docx.Document(io.BytesIO(post(client, "markdown-to-word", md).content))
    runs = {r.text: r for r in d.paragraphs[0].runs}
    assert d.paragraphs[0].text.startswith("one\ntwo H2O line open")
    assert runs["2"].font.subscript and runs["line"].font.underline
    assert d.tables[0].cell(0, 0).text == "cell"


def test_word_tables_and_lists_become_plain_markdown(client):
    d = docx.Document()
    for item in ("One", "Two"):
        d.add_paragraph(item, style="List Bullet")
    t = d.add_table(3, 3, style="Table Grid")
    for i in range(9):
        t.cell(i // 3, i % 3).text = f"c{i}"
    t.cell(1, 0).merge(t.cell(2, 0))
    t.cell(1, 1).merge(t.cell(1, 2))
    out = io.BytesIO()
    d.save(out)
    text = post(client, "word-to-markdown", out.getvalue()).text
    assert "- One\n- Two" in text and "<table" not in text
    rows = [[c.strip() for c in line.strip("|").split("|")] for line in text.splitlines() if line.startswith("|")]
    assert rows[0] == ["c0", "c1", "c2"] and all(len(r) == 3 for r in rows)
    assert rows[2] == ["c3<br>c6", "c4<br>c5", ""] and rows[3] == ["", "c7", "c8"]


def test_pictures_neither_hide_text_nor_add_pages(client):
    d = pymupdf.open()
    for _ in range(2):
        page = d.new_page(width=960, height=540)
        page.insert_image(page.rect, stream=png((960, 540), "navy"))
        page.draw_rect((60, 130, 900, 500), color=None, fill=(1, 1, 1))
        for i in range(7):
            page.insert_text((90, 180 + i * 45), f"Point number {i}", fontsize=24)
        page.insert_image((600, 200, 880, 420), stream=png())
    result = to_docx(client, d)
    body = result.element.body
    anchors = body.xpath(".//wp:anchor")
    assert not body.xpath(".//wp:inline")
    assert len(anchors) >= 4 and all(a.get("behindDoc") == "1" for a in anchors)
    heights = [int(a.get("relativeHeight")) for a in anchors[: len(anchors) // 2]]
    assert heights == sorted(set(heights))
    assert all(s.bottom_margin == 0 for s in result.sections)
    out = io.BytesIO()
    result.save(out)
    with pymupdf.open(stream=post(client, "word-to-pdf", out.getvalue()).content) as p:
        assert len(p) == 2 and "Point number 6" in p[1].get_text()


def test_icons_beside_text_keep_the_page_editable(client):
    d = pymupdf.open()
    for _ in range(2):
        page = d.new_page()
        for x, label in ((72, "me@example.com"), (250, "Da Nang")):
            shape = page.new_shape()
            shape.draw_circle((x + 6, 96), 6)
            shape.draw_bezier((x + 2, 96), (x + 4, 90), (x + 8, 102), (x + 10, 96))
            shape.finish(color=None, fill=(0, 0, 0), even_odd=True)
            shape.commit()
            page.insert_text((x + 18, 100), label, fontsize=11)
        for i in range(3):
            page.insert_text((72, 114 + i * 14), f"Line {i} of the summary below the contact row", fontsize=11)
    result = to_docx(client, d)
    text = "\n".join(p.text for p in result.paragraphs)
    assert text.count("me@example.com") == 2 and text.count("Line 2 of the summary") == 2
    assert result.element.body.xpath(".//pic:pic")


def test_word_quirks_survive_in_the_pdf(client):
    """Things Word forgives and LibreOffice doesn't."""
    from docx.enum.text import WD_LINE_SPACING
    from docx.oxml import parse_xml
    from docx.oxml.ns import nsdecls, qn
    from docx.shared import Pt

    d = docx.Document()
    link = d.add_paragraph("Mail ").add_run()
    link._r.append(parse_xml(f'<w:hyperlink {nsdecls("w")} w:anchor="x"><w:r><w:t>me@example.com</w:t></w:r></w:hyperlink>'))

    bullet = d.add_paragraph()
    bullet.paragraph_format.tab_stops.add_tab_stop(Pt(12))
    bullet.add_run().add_picture(io.BytesIO(png()), width=Pt(4))
    for name in ("distT", "distB", "distL", "distR"):
        bullet._p.xpath(".//wp:inline")[0].attrib.pop(name, None)
    bullet.add_run("\tBeside")

    table = d.add_table(1, 2, style="Table Grid")
    table.autofit = False
    for cell, width in zip(table.rows[0].cells, (300, 100)):
        cell.width = Pt(width)
        cell.text = "Cell"
    for column in table._tbl.tblGrid.findall(qn("w:gridCol")):
        column.w = Pt(200)

    d.add_paragraph()
    tight = d.add_paragraph()
    run = tight.add_run("H\u1eceA")
    run.font.name, run.font.size = "Tahoma", Pt(24)
    tight.paragraph_format.line_spacing_rule = WD_LINE_SPACING.EXACTLY
    tight.paragraph_format.line_spacing = Pt(24)
    out = io.BytesIO()
    d.save(out)

    with pymupdf.open(stream=post(client, "word-to-pdf", out.getvalue()).content) as p:
        page = p[0]
        at = {w[4]: w for w in page.get_text("words")}
        left = at["Mail"][0]
        assert "me@example.com" in at
        assert abs(at["Beside"][0] - left - 12) < 1
        cells = [w for w in page.get_text("words") if w[4] == "Cell"]
        assert abs(cells[1][0] - cells[0][0] - 300) < 2
        # The hook above the O is there: ink above the top of the H.
        word = at["H\u1eceA"]
        third = (word[2] - word[0]) / 3
        rows = []
        for x in (word[0], word[0] + third):
            pix = page.get_pixmap(dpi=300, colorspace="gray", clip=(x, word[1] - 12, x + third * 0.9, word[3] + 4))
            rows.append(next(y for y in range(pix.height) if min(pix.samples[y * pix.stride:(y + 1) * pix.stride]) < 100))
        assert rows[0] - rows[1] > 20


def test_common_fonts_are_there():
    import subprocess

    for asked, found in {
        "Source Sans Pro": "Metric Source Sans Pro", "Roboto": "Roboto", "Open Sans": "Open Sans", "Lato": "Lato",
        "Montserrat": "Montserrat", "Inter": "Inter", "Tahoma": "Metric Tahoma", "Calibri": "Carlito",
    }.items():
        assert subprocess.run(["fc-match", "-f", "%{family[0]}", asked], capture_output=True, text=True).stdout == found


def test_unknown_fonts_become_sans_serif(client):
    d = docx.Document()
    for name in ("Poppins", "Playfair Display"):
        d.add_paragraph().add_run(name).font.name = name
    out = io.BytesIO()
    d.save(out)
    with pymupdf.open(stream=post(client, "word-to-pdf", out.getvalue()).content) as p:
        used = {s["text"]: s["font"] for b in p[0].get_text("dict")["blocks"] for l in b.get("lines", []) for s in l["spans"]}
    assert "Sans" in used["Poppins"] and "Serif" in used["Playfair Display"]


def test_drawn_bold_and_italic_are_kept(client):
    """PDFs without bold or italic fonts outline or slant the regular one instead."""
    d = pymupdf.open()
    page = d.new_page()
    page.insert_text((72, 100), "Plain words", fontsize=12)
    page.insert_text((72, 140), "Heavy words", fontsize=12, render_mode=2, border_width=0.04, color=(0, 0, 0), fill=(0, 0, 0))
    page.insert_text((72, 180), "Hollow words", fontsize=12, render_mode=1, border_width=0.04)
    page.insert_text((72, 220), "Leaning words", fontsize=12, morph=(pymupdf.Point(72, 220), pymupdf.Matrix(1, 0, -0.21, 1, 0, 0)))
    page.insert_text((300, 400), "Turned words", fontsize=12, rotate=90)
    runs = {r.text.strip(): r for p in to_docx(client, d).paragraphs for r in p.runs if r.text.strip()}
    assert runs["Heavy words"].bold and not runs["Heavy words"].italic
    assert runs["Leaning words"].italic and not runs["Leaning words"].bold
    for name in ("Plain words", "Hollow words"):
        assert not runs[name].bold and not runs[name].italic
    assert not any(r.italic for t, r in runs.items() if t.startswith("Turned"))


def test_short_lines_in_a_cell_stay_apart(client):
    d = pymupdf.open()
    page = d.new_page()
    page.draw_rect((72, 100, 252, 170), color=(0, 0, 0))
    page.draw_line((72, 200), (252, 200), color=(0, 0, 0))
    page.draw_rect((72, 170, 252, 200), color=(0, 0, 0))
    for y, x, text in ((118, 120, "Code: ZC3M2P"), (136, 130, "Ticket: 175156238"), (154, 80, "Agency: WEB")):
        page.insert_text((x, y), text, fontsize=12)
    result = to_docx(client, d)
    lines = [p.text.strip() for t in result.tables for row in t.rows for c in row.cells for p in c.paragraphs]
    assert {"Code: ZC3M2P", "Ticket: 175156238", "Agency: WEB"} <= set(lines)


def test_joined_lines_keep_their_words_apart(client):
    d = pymupdf.open()
    page = d.new_page()
    font = pymupdf.Font(fontfile="/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf")
    writer = pymupdf.TextWriter(page.rect)
    for i, text in enumerate(("Tuyến đường sắt này được bình chọn là đẹp nhất,", "đáng trải nghiệm nhất thế giới trong năm vừa rồi", "đó.")):
        writer.append((72, 100 + i * 24), text, font=font, fontsize=20)
    writer.write_text(page)
    text = " ".join(" ".join(p.text for p in to_docx(client, d).paragraphs).split())
    assert "nhất, đáng" in text and "rồi đó" in text


def rows_of(pdf_bytes):
    """Text of each row on each page, from top to bottom."""
    pages = []
    for page in pymupdf.open(stream=pdf_bytes):
        rows = {}
        for x0, _, _, y1, word, *_ in page.get_text("words"):
            rows.setdefault(round(y1 / 4), []).append((x0, word))
        pages.append([" ".join(word for _, word in sorted(rows[y])) for y in sorted(rows)])
    return pages


def contract():
    """Justified, numbered clauses, each number followed by a tab, and a paragraph that isn't justified."""
    d = docx.Document()
    d.styles["Normal"].font.name = "Arial"
    d.styles["Normal"].font.size = docx.shared.Pt(11)
    text = "The Consultant shall perform the Services with reasonable skill, care and diligence and complete the tasks. "
    for number in range(1, 9):
        p = d.add_paragraph(f"{number}.1\t{text * (1 + number % 3)}".rstrip())
        p.alignment = docx.enum.text.WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.left_indent = docx.shared.Pt(28)
        p.paragraph_format.first_line_indent = docx.shared.Pt(-28)
    d.add_paragraph(("Revenue grew steadily through the year as new regions opened. " * 6).strip())
    out = io.BytesIO()
    d.save(out)
    return out.getvalue()


def test_paragraphs_keep_their_rows_and_alignment(client):
    original = post(client, "word-to-pdf", contract()).content
    converted = post(client, "pdf-to-word", original).content
    d = docx.Document(io.BytesIO(converted))
    clauses = [p for p in d.paragraphs if "Consultant" in p.text]
    assert len(clauses) == 8
    justify = docx.enum.text.WD_ALIGN_PARAGRAPH.JUSTIFY
    assert all(p.alignment == justify and re.match(r"\d\.1\t\S", p.text) for p in clauses)
    assert all(p.paragraph_format.first_line_indent.pt == pytest.approx(-28, abs=1.5) for p in clauses)
    assert next(p for p in d.paragraphs if "Revenue" in p.text).alignment != justify
    assert rows_of(post(client, "word-to-pdf", converted).content) == rows_of(original)


def test_narrower_spaces_count_in_the_pdf(client):
    d = docx.Document()
    for spacing in (0, -20):  # In twentieths of a point.
        p = d.add_paragraph()
        for word in ["one", "two", "three", "four", "five", "six"]:
            for text in (word, " "):
                run = p.add_run(text)
                run.font.name, run.font.size = "Arial", docx.shared.Pt(11)
                if text == " " and spacing:
                    run._r.rPr.append(parse_xml(f'<w:spacing {nsdecls("w")} w:val="{spacing}"/>'))
    out = io.BytesIO()
    d.save(out)
    words = pymupdf.open(stream=post(client, "word-to-pdf", out.getvalue()).content)[0].get_text("words")
    plain, tight = (w[0] for w in words if w[4] == "six")
    assert plain - tight == pytest.approx(5, abs=0.5)
