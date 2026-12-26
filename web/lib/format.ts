import type { Locale } from "./routes";

export function formatBytes(bytes: number, locale: Locale) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;
}

export const withExtension = (name: string, extension: string) =>
  `${name.replace(/\.[^.]+$/, "") || "file"}.${extension}`;
