import type { Metadata } from "next";
import Link from "next/link";
import { SheetPair } from "@/components/file-sheet";
import { HomeDrop } from "@/components/home-drop";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { TOOLS } from "@/lib/tools";

const title = `${SITE.name}: Free PDF, Word, Image and QR Tools`;

export const metadata: Metadata = {
  ...pageMetadata(
    "/",
    title,
    "Free online tools to convert PDF, Word and Markdown files, remove image backgrounds and design QR codes. No sign-up and no watermark.",
  ),
  title: { absolute: title },
};

export default function Home() {
  return (
    <>
      <div className="bg-desk">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:py-20">
          <div>
            <h1 className="text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-6xl">
              Drop a file. Choose what it becomes.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted">
              Convert PDF, Word and Markdown, cut out photo backgrounds, and design QR codes. It&apos;s free, with no
              account and no watermark.
            </p>
          </div>
          <HomeDrop />
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="mt-14 text-2xl font-bold tracking-tight">All tools</h2>
        <ul className="mt-5 grid gap-x-12 border-t border-line md:grid-cols-2">
          {TOOLS.map((t) => (
            <li key={t.slug} className="border-b border-line">
              <Link href={`/${t.slug}`} className="group flex items-center gap-5 py-5">
                <SheetPair tool={t} />
                <span>
                  <span className="block text-lg font-semibold group-hover:underline">{t.name}</span>
                  <span className="block text-muted">{t.card}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <section className="mt-14 max-w-3xl">
          <h2 className="text-2xl font-bold tracking-tight">What happens to your files</h2>
          <p className="mt-4">
            Conversions run on our server. Your file travels over an encrypted connection, is processed, and is deleted
            as soon as the conversion ends. For photos, only a smaller copy is sent. QR codes are made entirely in your browser. The{" "}
            <Link href="/privacy" className="font-semibold text-brand underline">privacy page</Link> has the details.
          </p>
        </section>
      </div>
    </>
  );
}
