import { ProsePage } from "@/components/prose-page";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata = pageMetadata("/contact", "Contact", `How to reach ${SITE.name} about a problem, a question or a suggestion.`, "/opengraph-image");

export default function Page() {
  return (
    <ProsePage title="Contact">
      {SITE.email ? (
        <p>
          Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> with questions, problems or suggestions.
        </p>
      ) : (
        <p>A contact address will be added here soon.</p>
      )}
      <p>
        If a conversion went wrong, tell us which tool you used, the message you saw, and what kind of file it was.
        Please don&apos;t send files that contain private information.
      </p>
    </ProsePage>
  );
}
