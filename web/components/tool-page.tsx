import Link from "next/link";
import { toolJsonLd } from "@/lib/seo";
import type { Locale } from "@/lib/routes";
import { TEXT } from "@/lib/text";
import { getTool, type Tool } from "@/lib/tools";
import { AdSlot } from "./ad-slot";
import { SheetPair } from "./file-sheet";
import { JsonLd } from "./json-ld";

/** The layout every tool shares: the tool first, then the guide, questions and related tools. */
export function ToolPage({ tool, locale, children }: { tool: Tool; locale: Locale; children: React.ReactNode }) {
  const text = TEXT[locale].tool;
  return (
    <>
      <JsonLd data={toolJsonLd(tool, locale)} />
      <div style={{ background: tool.color }}>
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-14 sm:px-6 sm:pt-14 sm:pb-20">
          <h1 className="sign text-[clamp(2rem,4.6vw,3.5rem)]">{tool.heading}</h1>
          <p className="mt-4 mb-9 max-w-2xl text-xl">{tool.lead}</p>
          {children}
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
        <AdSlot slot="tool" />
        <article>
          <h2 className="mt-14 sign text-2xl sm:text-3xl">{text.how}</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-6 marker:font-bold marker:text-ink">
            {tool.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          {tool.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="mt-12 sign text-2xl sm:text-3xl">{s.heading}</h2>
              {s.body.map((p) => (
                <p key={p} className="mt-4">{p}</p>
              ))}
            </section>
          ))}
        </article>
        <AdSlot slot="article" />
        <section>
          <h2 className="mt-12 sign text-2xl sm:text-3xl">{text.questions}</h2>
          <dl className="mt-4 divide-y divide-line border-y border-line">
            {tool.faq.map(({ q, a }) => (
              <div key={q} className="py-4">
                <dt className="font-semibold">{q}</dt>
                <dd className="mt-1 text-muted">{a}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h2 className="mt-12 sign text-2xl sm:text-3xl">{text.related}</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {tool.related.map((slug) => getTool(slug, locale)).map((t) => (
              <li key={t.slug}>
                <Link href={t.path} style={{ background: t.color }}
                  className="block h-full rounded-lg p-4 font-semibold hover:underline">
                  <SheetPair tool={t} className="w-8" />
                  <span className="mt-3 block">{t.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
