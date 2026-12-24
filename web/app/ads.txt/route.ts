import { SITE } from "@/lib/site";

export const dynamic = "force-static";

/** Tells ad buyers that Google may sell ads here. f08c47fec0942fa0 is Google's own fixed ID. */
export function GET() {
  if (!SITE.adsClient) return new Response("Not found", { status: 404 });
  return new Response(`google.com, ${SITE.adsClient.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
