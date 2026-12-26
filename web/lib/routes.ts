/** Every page's address in each language. The keys never change; tools use them as their ID. */
export type Locale = "en" | "vi";

export const LOCALES: Locale[] = ["en", "vi"];

export const PATHS = {
  home: { en: "/", vi: "/vi" },
  "pdf-to-word": { en: "/pdf-to-word", vi: "/vi/chuyen-pdf-sang-word" },
  "word-to-pdf": { en: "/word-to-pdf", vi: "/vi/chuyen-word-sang-pdf" },
  "markdown-to-word": { en: "/markdown-to-word", vi: "/vi/chuyen-markdown-sang-word" },
  "word-to-markdown": { en: "/word-to-markdown", vi: "/vi/chuyen-word-sang-markdown" },
  "qr-code-generator": { en: "/qr-code-generator", vi: "/vi/tao-ma-qr" },
  "remove-background": { en: "/remove-background", vi: "/vi/tach-nen-anh" },
  about: { en: "/about", vi: "/vi/gioi-thieu" },
  contact: { en: "/contact", vi: "/vi/lien-he" },
  privacy: { en: "/privacy", vi: "/vi/quyen-rieng-tu" },
  terms: { en: "/terms", vi: "/vi/dieu-khoan" },
} satisfies Record<string, Record<Locale, string>>;

export type PageKey = keyof typeof PATHS;
export type ToolSlug = Exclude<PageKey, "home" | "about" | "contact" | "privacy" | "terms">;

/** The same page in another language, or that language's home page when there's no match. */
export function translatePath(path: string, to: Locale) {
  const page = Object.values(PATHS).find((p) => LOCALES.some((l) => p[l] === path));
  return (page ?? PATHS.home)[to];
}
