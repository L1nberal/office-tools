import Link from "next/link";
import { ProsePage } from "@/components/prose-page";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { TOOLS } from "@/lib/tools";

export const metadata = pageMetadata("/about", "About", `What ${SITE.name} does, how the tools work, and the open-source projects behind them.`, "/opengraph-image");

export default function Page() {
  return (
    <ProsePage title={`About ${SITE.name}`}>
      <p>
        {SITE.name} is a small set of free tools for everyday file jobs. Each one does a single thing, works without an
        account, and tells you plainly when a file is outside what it can handle.
      </p>
      <ul>
        {TOOLS.map((t) => (
          <li key={t.slug}><Link href={`/${t.slug}`}>{t.name}</Link>: {t.card}</li>
        ))}
      </ul>
      <h2>How it&apos;s paid for</h2>
      <p>Ads pay for the servers. They never change what a tool does or how good the result is.</p>
      <h2>Built on open source</h2>
      <p>
        The converters use LibreOffice, pandoc, pdf2docx, PyMuPDF, ONNX Runtime and the IS-Net model from the DIS
        project. QR codes use qr-code-styling and jsQR.
        {SITE.converterSource && (
          <> The source code of our converter service is <a href={SITE.converterSource}>published under the AGPL</a>.</>
        )}
      </p>
    </ProsePage>
  );
}
