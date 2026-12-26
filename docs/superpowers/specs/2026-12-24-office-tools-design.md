# Office tools website: design

Status: approved 2026-12-24, including publishing the converter source. "You" is the site owner.

## Intent

A public website of free file tools. Visitors find a tool through Google
search, use it without an account, and ads pay for the site.

**Goals**
- Six tools that work reliably: QR code generator, background remover,
  PDF → DOCX, DOCX → PDF, Markdown → DOCX, DOCX → Markdown.
- Technically strong SEO for each tool.
- Google Analytics and Google AdSense, ready to switch on.

**Non-goals (first version):** accounts, database, payments, stored files or
history, batch conversion, OCR, languages other than English.

**Would count as failure:** ads that shift the page or look like download
buttons, copy that makes false privacy claims, uploaded files left on disk, or
one large upload taking the site down.

## Approaches

1. **Everything in the browser.** Cheapest and most private, but weaker on
   complex PDF and DOCX files. Rejected by you.
2. **Conversion on our own server (your choice).** Better on complex files.
   Costs a monthly server and needs upload limits and cleanup.
   - *2a. Next.js plus a separate converter container* (builder's pick). The
     heavy tools are isolated, can be limited or scaled alone, and a converter
     crash leaves the site up.
   - *2b. One container with everything.* Slightly simpler to start, but a heavy
     conversion competes with page loads, which hurts users and SEO.

## Architecture

    visitor -> reverse proxy (HTTPS)
                 -> web: Next.js pages + /api/convert/*
                       -> converter: Python, internal network only

- **web:** Next.js App Router, TypeScript, Tailwind. Pages are statically
  rendered. The API route checks tool name, size and rate limit, then streams
  the file to the converter and the result back.
- **converter:** FastAPI container, not reachable from the internet and with no
  outbound internet access.
- `docker compose up` runs everything, locally and on the server.
- No database. Rate-limit counters live in memory, enough for one server.

## Tools

| Page | Runs on | Engine |
|---|---|---|
| `/qr-code-generator` | browser | qr-code-styling (MIT) |
| `/remove-background` | server | onnxruntime (MIT) running isnet-general-use weights (DIS project, Apache-2.0) |
| `/pdf-to-word` | server | pdf2docx (MIT) on a pinned PyMuPDF (AGPL, see below) |
| `/word-to-pdf` | server | LibreOffice |
| `/markdown-to-word` | server | pandoc |
| `/word-to-markdown` | server | pandoc |

- **QR:** link, text, Wi-Fi, email, phone and contact content. Dot and corner
  shapes, colors, gradients, logo, margin, error correction, ready-made style
  presets. PNG and SVG download. Warn when contrast is too low to scan.
  It stays in the browser because the preview must update as people type.
- **Background remover:** JPG, PNG, WebP. Before/after preview; transparent PNG
  or a solid background color. When the cutout shows several separate things
  (`web/lib/parts.ts`), people choose which to keep. This runs in the browser on the
  server's normal result, so things that touch count as one. The background then breaks
  into particles (`web/lib/scene.ts`), or fades for people who prefer less motion.
- **PDF → DOCX:** clear message for password-protected files and for scans,
  which have no text to extract. `app/pdf_layout.py` restores what pdf2docx drops:
  rules, boxes, bullets, form lines, columns and pages it can't parse.
- **DOCX → PDF:** `converter/fonts/build.py` reshapes free fonts to the letter
  widths of 26 common Word fonts (`widths.json`, numbers only), so lines and pages
  break where they do in Word. Carlito, Liberation and Noto cover the rest.
- **Markdown → DOCX:** upload or paste. GitHub-style tables, task lists, code.
- **DOCX → Markdown:** copy or download. If the document contains images, the
  result is a zip holding the `.md` and an images folder.

## The AGPL question

pdf2docx gives the best editable output of the free options considered, but
depends on PyMuPDF, which is AGPL or paid commercial. AGPL is aimed at network
services: users must be offered the service's source.

Proposed: publish the `converter/` folder as open source and link to it from the
site footer. The website itself stays private and talks to it over HTTP.
Alternatives: buy an Artifex licence, or use LibreOffice's PDF import, which is
permissive enough but tends to produce text boxes that are awkward to edit.
This is an engineering reading, not legal advice.

## Safety limits (builder's calls, all configurable)

- 20 MB per file, 100 PDF pages, images scaled down above 25 megapixels.
- 20 conversions per visitor per 10 minutes.
- Two conversions at a time, a short queue, then a "busy, try again" message.
- 90-second timeout that kills the whole process group.
- File type checked by content, not only by extension; zip-bomb check on DOCX.
- pandoc runs with `--sandbox`; LibreOffice gets a fresh profile per job.
- Each job has its own temporary folder, deleted when it ends, success or not.
  Leftovers from a crash are cleared at startup. File names and contents are not
  logged.

## SEO

- One static page per tool, with its own title, description, canonical URL,
  how-to steps, useful explanation, honest limits, FAQ and related tools.
- `sitemap.xml`, `robots.txt`, share images, and JSON-LD (WebApplication,
  BreadcrumbList, FAQPage). Google decides whether to show rich results.
- Google Search Console verification through a setting.
- Fast pages: tool code loads only on its own page, and ad slots reserve their
  height so nothing jumps.
- Rankings cannot be guaranteed. They also depend on domain age, links and
  competition.

## Analytics, ads and consent

- Settings: site URL, GA4 ID, AdSense publisher ID, ad slot IDs, Search Console
  token. With an ID unset, its script is not loaded.
- Events: tool used, conversion finished, conversion failed, download. Never
  file names or contents.
- `ads.txt` generated from the publisher ID.
- Ads sit below the tool and within the article, away from the download button.
- Consent Mode v2, denied by default in the EEA, UK and Switzerland. Google
  requires a certified consent platform for personalized ads there, so consent
  uses AdSense's own Privacy & messaging, enabled in the AdSense account, rather
  than a homemade banner.
- Pages: about, contact, privacy, terms. Privacy text states plainly that files
  are uploaded, processed and deleted. You supply the contact email and should
  review the legal text.

## Hosting

Updated 2026-12-24: the owner chose Vercel (Pro). The site and the converter container deploy as one project through
`vercel.json`. Documents above 4 MB pass through a private Vercel Blob store, which
keeps the 20 MB limit, and are deleted after converting; photos are shrunk in the browser before upload. The original
self-hosted setup below still works.

Any VPS that runs Docker, from about 2 vCPU and 4 GB RAM. Static-only hosts such
as Cloudflare Pages no longer fit. A domain is needed for AdSense.

## Testing

- Converter: real files through every endpoint, checking the output's contents,
  plus bad, oversized, encrypted and scanned files, and temp-file cleanup.
- QR: decode generated codes for every preset and confirm the content matches.
- Site: every tool used in a real browser at desktop and phone sizes; metadata,
  sitemap and structured data checked on the production build.

## Left to the builder

Visual design, site name placeholder (one setting), exact copy, component
structure and library versions.

## Vietnamese version (added 2026-12-26)

Every page exists in English and Vietnamese, with its own address, metadata and copy
written for how people search in that language. Visitors choose with a link in the
header; nothing redirects by location or browser language, so search engines can reach
both versions.
