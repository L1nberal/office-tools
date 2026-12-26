"use client";

import { usePathname } from "next/navigation";
import { translatePath } from "@/lib/routes";
import { useLocale } from "./text";

/** Leads to this same page in the other language. */
export function LanguageLink({ className }: { className?: string }) {
  const path = usePathname();
  const other = useLocale() === "en" ? "vi" : "en";
  return (
    <a href={translatePath(path, other)} hrefLang={other} lang={other} className={className}>
      {other === "vi" ? "Tiếng Việt" : "English"}
    </a>
  );
}
