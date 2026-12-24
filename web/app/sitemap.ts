import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { CONTENT_UPDATED, TOOLS } from "@/lib/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", ...TOOLS.map((t) => `/${t.slug}`), "/about", "/contact", "/privacy", "/terms"];
  return paths.map((path) => ({ url: `${SITE.url}${path || "/"}`, lastModified: CONTENT_UPDATED }));
}
