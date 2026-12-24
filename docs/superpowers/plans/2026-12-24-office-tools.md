# Office Tools Implementation Plan

> **For agentic workers:** executed natively in one session with superpowers:executing-plans. Commits are left out: the owner has not asked for a git repository.

**Goal:** A public, ad-funded Next.js site with six file tools, conversions running on our own server.

**Architecture:** `web/` (Next.js, static tool pages plus one API route) forwards files to `converter/` (FastAPI, internal network only). QR codes are generated in the browser. No database.

**Tech Stack:** Next.js, TypeScript, Tailwind, qr-code-styling, FastAPI, LibreOffice, pandoc, pdf2docx, onnxruntime with IS-Net weights, Docker Compose, Caddy.

**Spec:** ../specs/2026-12-24-office-tools-design.md

## Global Constraints

- 20 MB per file; 100 PDF pages; images above 25 megapixels are scaled down.
- 20 conversions per visitor per 10 minutes; 2 at a time; 90-second timeout.
- PyMuPDF pinned; `converter/` is AGPL-3.0, `web/` stays private.
- Never log file names or contents. Job folders are always deleted.
- No Google script loads while its ID is unset.
- Copy never claims that files stay on the device (the QR tool excepted).

## Review Focus

1. QR text with accents or CJK characters must scan back exactly (Task 3).
2. Phone photos with EXIF rotation must come out upright (Task 1).
3. Password-protected or legacy `.doc` files get a specific message (Task 1).
4. Vietnamese and CJK documents keep their text in every conversion (Task 1).
5. Many uploads at once end in a "busy" message, not a crash (Task 1).

## Task 1: Converter service

**Files:** `converter/app/{main,jobs,engines,validate,pdf_worker}.py`, `converter/tests/test_converter.py`, `converter/Dockerfile`

**Produces:** `POST /convert/{tool}` with the raw file as body; tools `pdf-to-word`, `word-to-pdf`, `markdown-to-word`, `word-to-markdown`, `remove-background`. Success: the file with its content type. Failure: `{"code","message"}`; codes `too_large, unsupported_type, legacy_doc, encrypted, scanned, too_many_pages, busy, timeout, failed`. `GET /health`.

- [ ] Tests with real files for each tool, asserting output contents, then each error code and that the job folder is empty afterwards
- [ ] Implement; run `pytest` inside the image

## Task 2: Web foundation

**Files:** `web/` scaffold, `lib/{site,tools,rate-limit,converter}.ts`, `app/api/convert/[tool]/route.ts`, shared layout, header, footer

**Produces:** `TOOLS: Tool[]` holding every tool's slug, copy, FAQ and metadata; `checkRateLimit(key, now?)`; the API route returning the converter's response or `{code,message}` including `rate_limited` and `unavailable`.

- [ ] Unit tests for the rate limiter, then the API route
- [ ] Shared `ToolPage` layout, home page with file drop that suggests tools

## Task 3: QR generator

**Files:** `web/lib/qr.ts`, `web/components/qr/*`, `web/lib/qr.test.ts`

**Produces:** `buildPayload(content): string` (URL, text, Wi-Fi, email, phone, vCard, with escaping), `toUtf8Binary(s)`, `contrastRatio(a,b)`, `PRESETS`.

- [ ] Unit tests for payloads and escaping; live preview, scan check, PNG and SVG download

## Task 4: Conversion tool pages

**Files:** `web/components/convert/*`

- [ ] Upload with progress, cancel, error and result states; Markdown paste; Markdown preview and copy; background color for cutouts

## Task 5: SEO, Analytics, ads, legal pages

**Files:** `web/app/{sitemap,robots}.ts`, `app/ads.txt/route.ts`, OG images, `components/{google,ad-slot,json-ld}.tsx`, about, contact, privacy, terms

- [ ] Unique metadata, canonical and JSON-LD per page; consent defaults run before any Google tag

## Task 6: Deployment and end-to-end check

**Files:** `docker-compose.yml`, `Caddyfile`, `.env.example`, `README.md`

- [ ] `docker compose up` serves the site; every tool used in a real browser at desktop and phone widths; metadata checked on the production build
