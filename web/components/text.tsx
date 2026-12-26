"use client";

import { createContext, useContext } from "react";
import type { Locale } from "@/lib/routes";
import { TEXT } from "@/lib/text";

const LocaleContext = createContext<Locale>("en");

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export const useLocale = () => useContext(LocaleContext);
/** The interface text in the page's language. */
export const useText = () => TEXT[useLocale()];
