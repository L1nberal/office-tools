"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Tool } from "@/lib/tools";
import { useText } from "./text";

/** The current tool's tab joins the colored folder below it. */
export function SiteNav({ tools }: { tools: Pick<Tool, "slug" | "path" | "name" | "color">[] }) {
  const path = usePathname();
  return (
    <nav aria-label={useText().tools} className="-mx-4 flex w-screen overflow-x-auto px-4 pt-2 [scrollbar-width:none] text-[15px] whitespace-nowrap sm:-mx-3 sm:w-auto sm:px-0">
      {tools.map((t) => {
        const here = path === t.path;
        return (
          <Link
            key={t.slug}
            href={t.path}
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
