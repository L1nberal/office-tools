import type { Metadata, Viewport } from "next";
import { type Locale, type PageKey, PATHS } from "./routes";
import { SITE } from "./site";
import { TEXT } from "./text";
import type { Tool } from "./tools";

export const siteMetadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  applicationName: SITE.name,
  verification: { google: SITE.googleVerification },
  other: SITE.adsClient ? { "google-adsense-account": SITE.adsClient } : {},
};

export const siteViewport: Viewport = { themeColor: "#ffffff" };

const OG_LOCALES = { en: "en_US", vi: "vi_VN" };

/** The same page in every language. Search engines ignore these links unless each version lists them all. */
export const alternates = (page: PageKey, base = "") => ({
  en: base + PATHS[page].en,
  vi: base + PATHS[page].vi,
  "x-default": base + PATHS[page].en,
});

/** Tool and home pages have their own share image file. Pages without one pass `shareImage`. */
export function pageMetadata(page: PageKey, locale: Locale, title: string, description: string, shareImage = false): Metadata {
  const url = PATHS[page][locale];
  const image = shareImage && (locale === "en" ? "/opengraph-image" : `/${locale}/opengraph-image`);
  return {
    title,
    description,
    alternates: { canonical: url, languages: alternates(page) },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      title,
      description,
      url,
      locale: OG_LOCALES[locale],
      alternateLocale: Object.values(OG_LOCALES).filter((l) => l !== OG_LOCALES[locale]),
      ...(image && { images: [{ url: image, width: 1200, height: 630 }] }),
    },
    twitter: { card: "summary_large_image", title, description, ...(image && { images: [image] }) },
  };
}

export function toolJsonLd(tool: Tool, locale: Locale) {
  const url = SITE.url + tool.path;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": `${url}#app`,
        name: tool.name,
        url,
        description: tool.description,
        inLanguage: locale,
        applicationCategory: tool.slug === "qr-code-generator" || tool.slug === "remove-background" ? "MultimediaApplication" : "BusinessApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        publisher: { "@id": `${SITE.url}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: TEXT[locale].home, item: SITE.url + PATHS.home[locale] },
          { "@type": "ListItem", position: 2, name: tool.name, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        inLanguage: locale,
        mainEntity: tool.faq.map(({ q, a }) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  };
}

export const siteJsonLd = () => ({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE.url}/#organization`, name: SITE.name, url: `${SITE.url}/`, logo: `${SITE.url}/apple-icon` },
    { "@type": "WebSite", "@id": `${SITE.url}/#website`, name: SITE.name, url: `${SITE.url}/`, inLanguage: ["en", "vi"], publisher: { "@id": `${SITE.url}/#organization` } },
  ],
});
