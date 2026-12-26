# Office Tools

A free file tools site: QR codes, background removal, PDF ↔ Word and Markdown ↔ Word.

- `web/`: the Next.js site and its one API route
- `converter/`: the conversion service (Python, LibreOffice, pandoc), licensed AGPL-3.0

There is no database. Uploaded files are deleted as soon as a conversion ends.

## Run it on your computer

```bash
docker compose up --build
```

Open http://localhost:4005. If that port is taken, put `WEB_PORT=4006` in `.env`.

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

## Deploy on Vercel

`vercel.json` deploys both parts as one project: `web/` as the public Next.js site and `converter/` as a private
container that only the site can reach. Vercel's services and container features are in beta.

You need the Pro plan. Vercel's terms limit the free Hobby plan to personal, non-commercial use, and ads earn money.
Hobby and trial accounts also let Vercel use content for AI training unless you opt out in the team settings, which
would contradict this site's privacy page.

1. Push this repository to GitHub and import it in Vercel. Keep the root directory as the repository root.
2. Add these environment variables before the first deployment:

   | Name | Value |
   |---|---|
   | `PORT` | `8000`, the port the converter listens on |
   | `NEXT_PUBLIC_SITE_URL` | `https://your-domain`, no trailing slash |
   | `NEXT_PUBLIC_SITE_NAME` | the site's name |
   | `NEXT_PUBLIC_CONTACT_EMAIL` | your public contact address |
   | `NEXT_PUBLIC_CONVERTER_SOURCE_URL` | the public repository with `converter/`, needed for the AGPL |
   | `NEXT_PUBLIC_GA_ID` | `G-…` |
   | `NEXT_PUBLIC_ADSENSE_CLIENT` | `ca-pub-…` |
   | `NEXT_PUBLIC_ADSENSE_SLOT_TOOL`, `NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE` | ad unit numbers |
   | `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | the Search Console token |

   The `NEXT_PUBLIC_` values are built into the pages, so redeploy after changing one.
3. Under Storage, create a Blob store with **Private** access and connect it to this project for Production and Preview.
   The site notices the store when it's built and raises the document limit from 4 MB to 20 MB. If you connect it
   after deploying, redeploy. You don't need the option that adds a read-write token.
4. Deploy, then add your domain under Settings, Domains.
5. Under Settings, Functions, choose Performance (4 GB, 2 CPUs) if background removal is too slow. It costs more.
6. Under Firewall, add a rate limit rule for paths starting with `/api/`, for example 20 requests per
   10 minutes per IP address or the closest your plan allows. The built-in limit counts separately on each server
   Vercel starts, so it's only a backstop there.
7. Set a spending limit under Billing.

**How large files work:** Vercel refuses requests above 4.5 MB. Documents above 4 MB therefore go straight from the
browser to the private store, through a link that accepts one file and expires after 10 minutes. The converter reads
the file, and the site deletes it when the conversion ends. If the visitor leaves before that, the store deletes it
after a day. Smaller documents are never stored, and photos are shrunk in the browser first. The code is in
`web/lib/storage.ts`. Servers without a Blob store don't use any of this.

To try the Vercel setup on your computer: `PORT=8000 npx vercel dev --local`

## Or run it on your own server

You need a domain and a server with Docker, about 2 CPUs and 4 GB of memory.

1. Point the domain and its `www` at the server.
2. Publish `converter/` as a public repository.
3. Copy `.env.example` to `.env` and fill it in.
4. Run `docker compose --profile live up -d --build`.

Caddy gets and renews the HTTPS certificate. If you put a CDN such as Cloudflare in front, change `clientKey` in
`web/lib/rate-limit.ts` to read the CDN's visitor address header. Otherwise all visitors share one limit.

## Try it on your phone

Start it with `WEB_BIND=0.0.0.0 docker compose up -d`, then open `http://<your computer's IP address>:4005` on the
computer and on a phone on the same Wi-Fi. Text codes you make at that address open on the phone. Everyone on the
network can reach the site while it runs this way, so run `docker compose up -d` afterwards to close it again.

## Set up Google

The names below are for your own server's `.env`. On Vercel, add `NEXT_PUBLIC_` in front.

1. **Search Console**: add the domain, put the HTML tag's `content` value in `GOOGLE_SITE_VERIFICATION`, rebuild,
   verify, then submit `https://your-domain/sitemap.xml`.
2. **Analytics**: create a GA4 property and put its `G-…` ID in `GA_ID`. The site sends `tool_start`, `tool_success`,
   `tool_error` and `tool_download`, never file names or contents.
3. **AdSense**: put your `ca-pub-…` ID in `ADSENSE_CLIENT` and rebuild. That adds the AdSense script and `/ads.txt`.
   Request the review. Once approved, create two display ad units and put their numbers in the two slot settings.
4. **Consent**: in AdSense, open Privacy & messaging, create the European regulations message, and switch on consent
   mode for both advertising and analytics. Until a visitor in Europe answers, ads and analytics storage stay denied.
   Leave Auto ads off, or keep them away from the tools, so ads can't be mistaken for download buttons.

## Languages

English is at `/` and Vietnamese at `/vi`. Every page links to its other version for visitors and, through `hreflang`,
for search engines. When you change one language, change the other:

- `web/lib/routes.ts`: page addresses
- `web/lib/tools.ts` and `web/lib/tools.vi.ts`: tool pages
- `web/lib/text/`: buttons, labels and messages
- `web/app/(en)/` and `web/app/vi/`: about, contact, privacy and terms

## Limits

Set these as `environment` values on the `converter` service: `MAX_PDF_PAGES` (100), `MAX_IMAGE_MEGAPIXELS` (25),
`JOB_TIMEOUT_SECONDS` (90), `CONCURRENCY` (2), `MAX_QUEUE` (8). The 20 MB file limit is
`NEXT_PUBLIC_MAX_FILE_MB` when the site is built, plus `Caddyfile` and the converter's `MAX_FILE_MB`. The visitor limit is in `web/lib/rate-limit.ts`.
