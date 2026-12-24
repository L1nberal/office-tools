import Link from "next/link";
import { ProsePage } from "@/components/prose-page";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata = pageMetadata("/terms", "Terms of use", `The terms for using the free file tools on ${SITE.name}.`, "/opengraph-image");

export default function Page() {
  return (
    <ProsePage title="Terms of use">
      <p>Last updated December 24, 2026.</p>
      <h2>Using the tools</h2>
      <p>
        The tools are free for personal and commercial use. Only upload files you have the right to use, and don&apos;t use
        the site for anything illegal, to spread malware, or to overload or get around the limits of the service.
      </p>
      <h2>Your content</h2>
      <p>Your files and the results stay yours. We process them only to give you the result you asked for.</p>
      <h2>No guarantee</h2>
      <p>
        Conversions aren&apos;t always perfect, so check the result before you rely on it and keep your original file. The
        service is provided as it is, without warranties, and may change or be unavailable at times. As far as the law
        allows, we aren&apos;t liable for losses that come from using it.
      </p>
      <h2>Questions</h2>
      <p>Use the details on the <Link href="/contact">contact page</Link>.</p>
    </ProsePage>
  );
}
