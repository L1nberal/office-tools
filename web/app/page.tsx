import type { Metadata } from "next";
import Link from "next/link";
import { FileSheet } from "@/components/file-sheet";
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

/** Where each folder's tab sits, so none hides behind another. */
const TAB_AT = ["4%", "24%", "44%", "8%", "30%", "52%"];

const TAB_LABEL: Record<string, string> = { "remove-background": "Photo to cutout", "qr-code-generator": "Anything to QR" };

export default function Home() {
  return (
    <>
      <div className="bg-brand text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-12 pb-20 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-20 lg:pb-32">
          <div>
            <h1 className="sign text-[clamp(2.25rem,5.2vw,4rem)]">Drop a file. Choose what it becomes.</h1>
            <p className="mt-6 max-w-lg text-xl">
              Convert PDF, Word and Markdown, cut out photo backgrounds, and design QR codes. It&apos;s free, with no
              account and no watermark.
            </p>
          </div>
          <div className="relative text-ink lg:rotate-2">
            <HomeDrop />
            <PaperClip />
          </div>
        </div>
      </div>
      <h2 className="sr-only">All tools</h2>
      <ul>
        {TOOLS.map((t, i) => (
          <li key={t.slug}>
            <Link href={`/${t.slug}`} className="folder" style={{ "--tool": t.color, "--at": TAB_AT[i] } as React.CSSProperties}>
              <span className="folder-tab" aria-hidden="true">{TAB_LABEL[t.slug] ?? `${t.from} to ${t.to}`}</span>
              <div className="folder-body">
                <div className="mx-auto max-w-6xl px-4 pt-7 pb-14 sm:px-6">
                  <h3 className="sign text-[clamp(1.6rem,3.6vw,2.75rem)]">{t.name}</h3>
                  <p className="mt-2 max-w-md text-lg">{t.card}</p>
                </div>
                <div className="folder-papers">
                  <FileSheet format={t.from} className="w-20 sm:w-36" />
                  <FileSheet format={t.to} className="w-20 sm:w-36" />
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <section className="relative -mt-7 rounded-t-3xl bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:gap-16 lg:py-24">
          <h2 className="sign text-3xl sm:text-4xl">What happens to your files</h2>
          <p className="text-lg">
            Conversions run on our server. Your file travels over an encrypted connection, is processed, and is deleted
            as soon as the conversion ends. For photos, only a smaller copy is sent. QR codes are made entirely in your
            browser. The <Link href="/privacy" className="font-semibold text-brand underline">privacy page</Link> has the
            details.
          </p>
        </div>
      </section>
    </>
  );
}

function PaperClip() {
  return (
    <svg viewBox="0 0 40 96" className="absolute -top-8 left-8 w-9" aria-hidden="true">
      <path d="M12 30v42a8 8 0 0 0 16 0V20a12 12 0 0 0-24 0v52" fill="none" stroke="#ffc933" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
