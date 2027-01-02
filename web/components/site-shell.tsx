import Link from "next/link";
import { siteJsonLd } from "@/lib/seo";
import { type Locale, PATHS } from "@/lib/routes";
import { SITE } from "@/lib/site";
import { TEXT } from "@/lib/text";
import { TOOLS } from "@/lib/tools";
import { GoogleTags } from "./google";
import { JsonLd } from "./json-ld";
import { LanguageMenu } from "./language-menu";
import { PrivacyChoices } from "./privacy-choices";
import { SiteNav } from "./site-nav";
import { LocaleProvider } from "./text";

/** The whole HTML document around every page. Each language has its own root layout that uses it. */
export function SiteShell({ locale, fonts, children }: { locale: Locale; fonts: string; children: React.ReactNode }) {
  const text = TEXT[locale];
  const tools = TOOLS[locale];
  return (
    <html lang={locale} className={fonts}>
      <head>
        <GoogleTags />
      </head>
      <body className="font-sans text-[17px] leading-relaxed antialiased">
        <LocaleProvider locale={locale}>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:m-2 focus:bg-white focus:p-2">
            {text.skip}
          </a>
          <header>
            <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
              <div className="flex items-center justify-between gap-4">
                <Link href={PATHS.home[locale]} className="sign flex items-center gap-2.5 text-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/icon.svg" alt="" width={28} height={28} />
                  {SITE.name}
                </Link>
                <LanguageMenu />
              </div>
              <SiteNav tools={tools.map(({ slug, path, name, color }) => ({ slug, path, name, color }))} />
            </div>
          </header>
          <main id="main">{children}</main>
          <footer className="bg-ink text-[15px] text-white">
            <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-[2fr_1fr] sm:px-6">
              <nav aria-label={text.allTools} className="grid grid-cols-2 gap-2">
                {tools.map((t) => (
                  <Link key={t.slug} href={t.path} className="hover:underline">
                    {t.name}
                  </Link>
                ))}
              </nav>
              <nav aria-label={text.aboutSite} className="grid content-start gap-2">
                {(["about", "contact", "privacy", "terms"] as const).map((page) => (
                  <Link key={page} href={PATHS[page][locale]} className="hover:underline">{text[page]}</Link>
                ))}
                <a href={locale === "vi" ? "https://linking-labs.site" : "https://linking-labs.site/en"} className="hover:underline">
                  Linking Labs
                </a>
                {SITE.converterSource && (
                  <a href={SITE.converterSource} className="hover:underline">{text.sourceCode}</a>
                )}
                {SITE.adsClient && <PrivacyChoices />}
              </nav>
            </div>
          </footer>
        </LocaleProvider>
        <JsonLd data={siteJsonLd()} />
      </body>
    </html>
  );
}
