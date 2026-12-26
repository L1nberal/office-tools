import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { alternates } from "@/lib/seo";
import { LOCALES, type PageKey, PATHS } from "@/lib/routes";
import { CONTENT_UPDATED } from "@/lib/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  return (Object.keys(PATHS) as PageKey[]).flatMap((page) =>
    LOCALES.map((locale) => ({
      url: SITE.url + PATHS[page][locale],
      lastModified: CONTENT_UPDATED,
      alternates: { languages: alternates(page, SITE.url) },
    })),
  );
}
