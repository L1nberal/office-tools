/**
 * Vercel refuses request bodies above 4.5 MB, so larger files wait in a private Blob store for the
 * few seconds a conversion takes. Smaller files, and servers without a store, never use this.
 */
import { del, issueSignedToken, presignUrl } from "@vercel/blob";

const UPLOAD_MINUTES = 10;
/** Deletes files whose conversion never started, for example because the visitor left. */
const TTL_DAYS = 1;

export const storageEnabled = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

export const isUploadId = (id: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id);

const pathOf = (id: string) => `uploads/${id}`;

/** A link that accepts one file of limited size, under a name nobody can guess. */
export async function createUpload(maximumSizeInBytes: number) {
  const id = crypto.randomUUID();
  const pathname = pathOf(id);
  const validUntil = Date.now() + UPLOAD_MINUTES * 60_000;
  const token = await issueSignedToken({ pathname, operations: ["put"], maximumSizeInBytes, validUntil });
  const { presignedUrl } = await presignUrl(token, {
    operation: "put",
    access: "private",
    pathname,
    maximumSizeInBytes,
    validUntil,
    allowOverwrite: false,
    addRandomSuffix: false,
    ttlDays: TTL_DAYS,
  });
  return { id, url: presignedUrl };
}

/** A short-lived link the converter uses to read the file. It skips the CDN, so no copy is cached. */
export async function readLink(id: string) {
  const pathname = pathOf(id);
  const validUntil = Date.now() + 3 * 60_000;
  const token = await issueSignedToken({ pathname, operations: ["get"], validUntil });
  const { presignedUrl } = await presignUrl(token, {
    operation: "get",
    access: "private",
    pathname,
    validUntil,
    useCache: false,
  });
  return presignedUrl;
}

export async function removeUpload(id: string) {
  try {
    await del(pathOf(id));
  } catch {
    console.error("Couldn't delete an upload; it expires within a day.");
  }
}
