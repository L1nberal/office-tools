import { fail, MAX_BYTES, refuse } from "@/lib/api";
import { createUpload, storageEnabled } from "@/lib/storage";

/** Hands the browser a link for uploading one large file straight to private storage. */
export async function POST(request: Request) {
  if (!storageEnabled()) return fail(404, "not_found", "Large uploads aren't set up on this server.");
  const refused = refuse(request, "upload");
  if (refused) return refused;
  try {
    return Response.json(await createUpload(MAX_BYTES), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail(503, "unavailable", "Uploads aren't working right now. Try again in a minute.");
  }
}
