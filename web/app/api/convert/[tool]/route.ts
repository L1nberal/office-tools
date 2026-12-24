import type { NextRequest } from "next/server";
import { checkRateLimit, clientKey } from "@/lib/rate-limit";
import { MAX_FILE_MB } from "@/lib/site";
import { CONVERTERS } from "@/lib/tools";

const MAX_BYTES = MAX_FILE_MB * 1024 * 1024;
/** Longer than the converter's own queue wait plus job timeout, so its message wins. */
const TIMEOUT_MS = 150_000;

const fail = (status: number, code: string, message: string, headers?: HeadersInit) =>
  Response.json({ code, message }, { status, headers });

const tooLarge = () => fail(413, "too_large", `Files can be up to ${MAX_FILE_MB} MB.`);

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

export async function POST(request: NextRequest, ctx: RouteContext<"/api/convert/[tool]">) {
  const { tool } = await ctx.params;
  if (!CONVERTERS.some((t) => t.slug === tool)) return fail(404, "not_found", "There's no such tool.");
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return fail(403, "forbidden", "Conversions have to start from this site.");
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return tooLarge();

  const limit = checkRateLimit(clientKey(request.headers));
  if (!limit.allowed) {
    const minutes = Math.ceil(limit.retryAfterSeconds / 60);
    return fail(
      429,
      "rate_limited",
      `You've reached the limit for now. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  try {
    const body = await readCapped(request);
    if (!body) return tooLarge();
    const upstream = await fetch(`${process.env.CONVERTER_URL ?? "http://127.0.0.1:8011"}/convert/${tool}`, {
      method: "POST",
      body,
      cache: "no-store",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
    const headers = new Headers({ "Cache-Control": "no-store" });
    for (const name of ["content-type", "content-length"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return fail(503, "unavailable", "The converter isn't responding. Try again in a minute.");
  }
}
