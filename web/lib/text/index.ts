import type { Locale } from "../routes";
import { en, type Text } from "./en";
import { vi } from "./vi";

export type { Text };
export const TEXT: Record<Locale, Text> = { en, vi };
