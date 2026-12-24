"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TOOLS } from "@/lib/tools";

/** The current tool's tab joins the colored folder below it. */
export function SiteNav() {
  const path = usePathname();
  return (
    <nav aria-label="Tools" className="-mx-4 flex max-w-[100vw] overflow-x-auto px-4 pt-2 [scrollbar-width:none] text-[15px] whitespace-nowrap sm:mx-0 sm:px-0">
      {TOOLS.map((t) => {
        const here = path === `/${t.slug}`;
        return (
          <Link
            key={t.slug}
            href={`/${t.slug}`}
            aria-current={here ? "page" : undefined}
            style={here ? { background: t.color } : undefined}
            className="rounded-t-lg px-3 pt-2.5 pb-3 font-medium -outline-offset-4 hover:underline aria-[current]:font-bold"
          >
            {t.name}
          </Link>
        );
      })}
    </nav>
  );
}
