import Link from "next/link";
import { toolJsonLd } from "@/lib/seo";
import { getTool, type Tool } from "@/lib/tools";
import { AdSlot } from "./ad-slot";
import { SheetPair } from "./file-sheet";
import { JsonLd } from "./json-ld";

/** The layout every tool shares: the tool first, then the guide, questions and related tools. */
export function ToolPage({ tool, children }: { tool: Tool; children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={toolJsonLd(tool)} />
      <div className="bg-desk">
        <div className="mx-auto max-w-6xl px-4 pt-8 pb-12 sm:px-6 sm:pt-12 sm:pb-16">
          <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">{tool.heading}</h1>
          <p className="mt-3 mb-8 max-w-2xl text-lg text-muted">{tool.lead}</p>
          {children}
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <AdSlot slot="tool" />
        <article>
          <h2 className="mt-14 text-2xl font-bold tracking-tight">How it works</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-6 marker:font-bold marker:text-brand">
            {tool.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          {tool.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="mt-12 text-2xl font-bold tracking-tight">{s.heading}</h2>
              {s.body.map((p) => (
                <p key={p} className="mt-4">{p}</p>
              ))}
            </section>
          ))}
        </article>
        <AdSlot slot="article" />
        <section>
          <h2 className="mt-12 text-2xl font-bold tracking-tight">Questions</h2>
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
          <h2 className="mt-12 text-2xl font-bold tracking-tight">Related tools</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {tool.related.map(getTool).map((t) => (
              <li key={t.slug}>
                <Link href={`/${t.slug}`} className="block h-full rounded-xl border border-line p-4 font-semibold hover:border-ink">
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
