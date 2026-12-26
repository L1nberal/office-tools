"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { LOCALES, type Locale, translatePath } from "@/lib/routes";
import { useLocale, useText } from "./text";

const NAMES: Record<Locale, string> = { en: "English", vi: "Tiếng Việt" };

/** Leads to this same page in another language. The links are always in the page, so search engines find them. */
export function LanguageMenu() {
  const path = usePathname();
  const locale = useLocale();
  const { language } = useText();
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = (e: Event) => {
      const details = menu.current;
      if (!details?.open) return;
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        details.querySelector("summary")?.focus();
      } else if (details.contains(e.target as Node)) return;
      details.open = false;
    };
    const events = ["pointerdown", "focusin", "keydown"];
    events.forEach((name) => document.addEventListener(name, close));
    return () => events.forEach((name) => document.removeEventListener(name, close));
  }, []);

  return (
    <details ref={menu} className="group relative text-[15px] font-medium">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full bg-desk px-4 hover:bg-brand-soft [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c5 5.500 5 12.500 0 18M12 3c-5 5.500-5 12.500 0 18" />
        </svg>
        <span className="sr-only">{language}: </span>
        {NAMES[locale]}
        <svg viewBox="0 0 16 16" className="size-3.5 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M3 6l5 5 5-5" />
        </svg>
      </summary>
      <ul className="absolute top-full right-0 z-30 mt-2 w-48 rounded-xl border border-line bg-white p-1.5 shadow-xl">
        {LOCALES.map((l) => (
          <li key={l}>
            <a
              href={l === locale ? path : translatePath(path, l)}
              hrefLang={l}
              lang={l}
              aria-current={l === locale ? "true" : undefined}
              className="flex min-h-11 items-center justify-between rounded-lg px-3 hover:bg-desk aria-[current]:font-bold"
            >
              {NAMES[l]}
              {l === locale && (
                <svg viewBox="0 0 16 16" className="size-4 text-brand" fill="none" stroke="currentColor" strokeWidth="2.500" aria-hidden="true">
                  <path d="M3 8.500l3.500 3.500L13 4.500" />
                </svg>
              )}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
