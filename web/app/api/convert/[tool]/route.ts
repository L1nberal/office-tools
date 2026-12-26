import { after, type NextRequest } from "next/server";
import { fail, MAX_BYTES, refuse, tooLarge } from "@/lib/api";
import { isUploadId, readLink, removeUpload, storageEnabled } from "@/lib/storage";
import { convertersIn } from "@/lib/tools";

/** Seconds. Vercel stops the function after this. */
export const maxDuration = 180;

/** Longer than the converter's own queue wait plus job timeout, so its message wins. */
const TIMEOUT_MS = 150_000;

async function readCapped(request: Request) {
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new Blob(chunks);
}

/** Converts the request body or, with ?upload=<id>, a file the browser put in storage first. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/convert/[tool]">) {
  const { tool } = await ctx.params;
  if (!convertersIn("en").some((t) => t.slug === tool)) return fail(404, "not_found", "There's no such tool.");

  const upload = request.nextUrl.searchParams.get("upload");
  if (upload !== null && !(storageEnabled() && isUploadId(upload)))
    return fail(400, "bad_upload", "That upload isn't valid. Choose the file again.");
  // Whatever happens below, the stored file goes once this request is over.
  if (upload) after(() => removeUpload(upload));

  const refused = refuse(request, "convert");
  if (refused) return refused;
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return tooLarge();

  try {
    const body = upload ? null : await readCapped(request);
    if (!upload && !body) return tooLarge();
    const upstream = await fetch(new URL(`/convert/${tool}`, process.env.CONVERTER_URL ?? "http://127.0.0.1:8011"), {
      method: "POST",
      body,
      headers: upload ? { "X-Source-Url": await readLink(upload) } : undefined,
      cache: "no-store",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
    const headers = new Headers({ "Cache-Control": "no-store" });
    const type = upstream.headers.get("content-type");
    if (type) headers.set("content-type", type);
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return fail(503, "unavailable", "The converter isn't responding. Try again in a minute.");
  }
}
