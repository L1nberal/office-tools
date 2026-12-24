# Office Tools

A free file tools site: QR codes, background removal, PDF ↔ Word and Markdown ↔ Word.

- `web/`: the Next.js site and its one API route
- `converter/`: the conversion service (Python, LibreOffice, pandoc), licensed AGPL-3.0

There is no database. Uploaded files are deleted as soon as a conversion ends.

## Run it on your computer

```bash
docker compose up --build
```

Open http://localhost:3000. If that port is taken, put `WEB_PORT=3005` in `.env`.

To work on the site with live reload:

```bash
docker build --target runtime -t office-tools-converter converter
docker run --rm -p 127.0.0.1:8011:8000 office-tools-converter
cd web && pnpm install && pnpm dev
```

## Tests

```bash
converter/run-tests.sh
cd web && pnpm test && pnpm typecheck
```

## Go live

You need a domain and a server with Docker, about 2 CPUs and 4 GB of memory.

1. Point the domain and its `www` at the server.
2. Publish `converter/` as a public repository.
3. Copy `.env.example` to `.env` and fill it in.
4. Run `docker compose --profile live up -d --build`.

Caddy gets and renews the HTTPS certificate. If you put a CDN such as Cloudflare in front, change `clientKey` in
`web/lib/rate-limit.ts` to read the CDN's visitor address header. Otherwise all visitors share one limit.

## Set up Google

1. **Search Console**: add the domain, put the HTML tag's `content` value in `GOOGLE_SITE_VERIFICATION`, rebuild,
   verify, then submit `https://your-domain/sitemap.xml`.
2. **Analytics**: create a GA4 property and put its `G-…` ID in `GA_ID`. The site sends `tool_start`, `tool_success`,
   `tool_error` and `tool_download`, never file names or contents.
3. **AdSense**: put your `ca-pub-…` ID in `ADSENSE_CLIENT` and rebuild. That adds the AdSense script and `/ads.txt`.
   Request the review. Once approved, create two display ad units and put their numbers in the two slot settings.
4. **Consent**: in AdSense, open Privacy & messaging, create the European regulations message, and switch on consent
   mode for both advertising and analytics. Until a visitor in Europe answers, ads and analytics storage stay denied.
   Leave Auto ads off, or keep them away from the tools, so ads can't be mistaken for download buttons.

## Limits

Set these as `environment` values on the `converter` service: `MAX_PDF_PAGES` (100), `MAX_IMAGE_MEGAPIXELS` (25),
`JOB_TIMEOUT_SECONDS` (90), `CONCURRENCY` (2), `MAX_QUEUE` (8). The 20 MB file limit is in `web/lib/site.ts`,
`Caddyfile` and the converter's `MAX_FILE_MB`. The visitor limit is in `web/lib/rate-limit.ts`.
