import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import Link from "next/link";
import { GoogleTags } from "@/components/google";
import { JsonLd } from "@/components/json-ld";
import { PrivacyChoices } from "@/components/privacy-choices";
import { siteJsonLd } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { TOOLS } from "@/lib/tools";
import "./globals.css";

const grotesk = Schibsted_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-grotesk" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  applicationName: SITE.name,
  verification: { google: SITE.googleVerification },
  other: SITE.adsClient ? { "google-adsense-account": SITE.adsClient } : {},
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={grotesk.variable}>
      <head>
        <GoogleTags />
      </head>
      <body className="font-sans text-[17px] leading-relaxed antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:m-2 focus:bg-white focus:p-2">
          Skip to content
        </a>
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-1 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icon.svg" alt="" width={28} height={28} />
              {SITE.name}
            </Link>
            <nav aria-label="Tools" className="-mx-4 flex max-w-[100vw] gap-x-5 overflow-x-auto px-4 text-[15px] whitespace-nowrap sm:mx-0 sm:px-0">
              {TOOLS.map((t) => (
                <Link key={t.slug} href={`/${t.slug}`} className="py-2 text-muted hover:text-ink hover:underline">
                  {t.name}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="mt-24 border-t border-line bg-desk text-[15px]">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[2fr_1fr] sm:px-6">
            <nav aria-label="All tools" className="grid grid-cols-2 gap-2">
              {TOOLS.map((t) => (
                <Link key={t.slug} href={`/${t.slug}`} className="hover:underline">
                  {t.name}
                </Link>
              ))}
            </nav>
            <nav aria-label="About this site" className="grid content-start gap-2">
              <Link href="/about" className="hover:underline">About</Link>
              <Link href="/contact" className="hover:underline">Contact</Link>
              <Link href="/privacy" className="hover:underline">Privacy</Link>
              <Link href="/terms" className="hover:underline">Terms</Link>
              {SITE.converterSource && (
                <a href={SITE.converterSource} className="hover:underline">Converter source code (AGPL)</a>
              )}
              {SITE.adsClient && <PrivacyChoices />}
            </nav>
          </div>
        </footer>
        <JsonLd data={siteJsonLd()} />
      </body>
    </html>
  );
}
