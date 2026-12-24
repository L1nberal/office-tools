import { checkRateLimit, clientKey } from "./rate-limit";
import { MAX_FILE_MB } from "./site";

export const MAX_BYTES = MAX_FILE_MB * 1024 * 1024;

export const fail = (status: number, code: string, message: string, headers?: HeadersInit) =>
  Response.json({ code, message }, { status, headers });

export const tooLarge = () => fail(413, "too_large", `Files can be up to ${MAX_FILE_MB} MB.`);

/** Refuses requests from other sites and visitors over the limit. Returns null when all is well. */
export function refuse(request: Request, purpose: "convert" | "upload") {
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return fail(403, "forbidden", "Conversions have to start from this site.");
  const limit = checkRateLimit(`${purpose}:${clientKey(request.headers)}`);
  if (limit.allowed) return null;
  const minutes = Math.ceil(limit.retryAfterSeconds / 60);
  return fail(
    429,
    "rate_limited",
    `You've reached the limit for now. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
    { "Retry-After": String(limit.retryAfterSeconds) },
  );
}
