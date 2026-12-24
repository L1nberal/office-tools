import Link from "next/link";
import { ProsePage } from "@/components/prose-page";
import { pageMetadata } from "@/lib/seo";
import { SITE, STORAGE_ABOVE_MB } from "@/lib/site";

export const metadata = pageMetadata("/privacy", "Privacy", `What ${SITE.name} does with your files, and how analytics, ads and cookies work on this site.`, "/opengraph-image");

export default function Page() {
  return (
    <ProsePage title="Privacy">
      <p>Last updated December 24, 2026.</p>
      <h2>Your files</h2>
      <p>
        When you convert a document or remove a background, your file is sent to our server over an encrypted
        connection. It&apos;s processed in a temporary folder that is deleted as soon as the job ends, whether it worked or
        not. For photos, your browser sends only a smaller copy. We don&apos;t read your files, keep copies, share them, or use them to train anything.
      </p>
      {STORAGE_ABOVE_MB > 0 && (
        <p>
          Documents over {STORAGE_ABOVE_MB} MB wait in private storage while they&apos;re converted, and are deleted
          straight afterwards. If you leave before the conversion starts, the file is deleted automatically about a day
          later. Nobody else can open it.
        </p>
      )}
      <p>
        We log which tool ran, how large the file was, how long it took and whether it worked. We don&apos;t log file names
        or contents.
      </p>
      <p>The QR code generator runs in your browser. What you type and any picture you add are not sent to our server. A text code can open a page on this site that shows your message. The message is part of the link itself, in a section that browsers don&apos;t send to servers, and that page has no analytics or ads. Anyone who scans the code can read it.</p>
      <h2>Your IP address</h2>
      <p>
        To stop one visitor from overloading the service, we count recent conversions by IP address. The count is held in
        memory, not saved to disk, and is used only for this.
      </p>
      <p>
        Our hosting provider runs the servers for us. It processes your requests on our behalf and keeps its own
        short-term logs, which include IP addresses, for security and troubleshooting.
      </p>
      {SITE.gaId && (
        <>
          <h2>Analytics</h2>
          <p>
            We use Google Analytics to see which pages and tools people use. It collects things like your device type,
            approximate location and the pages you visit, and uses cookies to tell visits apart. It never receives your
            files or their names. You can opt out with{" "}
            <a href="https://tools.google.com/dlpage/gaoptout">Google&apos;s browser add-on</a>.
          </p>
        </>
      )}
      {SITE.adsClient && (
        <>
          <h2>Ads</h2>
          <p>
            Third-party vendors, including Google, use cookies to serve ads based on your earlier visits to this site or
            other sites. Google&apos;s advertising cookies let it and its partners show ads based on those visits.
          </p>
          <p>
            You can turn off personalized ads in <a href="https://myadcenter.google.com/">Google&apos;s ad settings</a>, or
            for many other vendors at <a href="https://www.aboutads.info/">aboutads.info</a>. Google explains more in{" "}
            <a href="https://policies.google.com/technologies/partner-sites">how it uses information from sites that use its services</a>.
          </p>
          <p>
            In the European Economic Area, the UK and Switzerland, you&apos;re asked for your choice first. You can change
            it later through “Ad privacy choices” at the bottom of any page.
          </p>
        </>
      )}
      <h2>Questions</h2>
      <p>Use the details on the <Link href="/contact">contact page</Link>.</p>
    </ProsePage>
  );
}
