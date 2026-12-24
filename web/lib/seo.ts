import type { Metadata } from "next";
import { SITE } from "./site";
import type { Tool } from "./tools";

/** Tool pages have their own share image file. Pages without one pass `image`. */
export function pageMetadata(path: string, title: string, description: string, image?: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE.name, title, description, url: path, locale: "en_US", ...(image && { images: [{ url: image, width: 1200, height: 630 }] }) },
    twitter: { card: "summary_large_image", title, description, ...(image && { images: [image] }) },
  };
}

export function toolJsonLd(tool: Tool) {
  const url = `${SITE.url}/${tool.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": `${url}#app`,
        name: tool.name,
        url,
        description: tool.description,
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
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE.url}/` },
          { "@type": "ListItem", position: 2, name: tool.name, item: url },
        ],
      },
      {
        "@type": "FAQPage",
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
    { "@type": "WebSite", "@id": `${SITE.url}/#website`, name: SITE.name, url: `${SITE.url}/`, publisher: { "@id": `${SITE.url}/#organization` } },
  ],
});
