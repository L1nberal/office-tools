import { STORAGE_ABOVE_MB } from "./site";

export class ConversionError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

type Options = { signal: AbortSignal; onUpload: (fraction: number) => void };

/** XHR, because fetch can't report upload progress. */
function send(method: "POST" | "PUT", url: string, body: Blob | null, { signal, onUpload }: Options) {
  return new Promise<XMLHttpRequest>((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException("Cancelled", "AbortError"));
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    if (body) xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.responseType = "blob";
    xhr.upload.onprogress = (e) => e.lengthComputable && onUpload(e.loaded / e.total);
    xhr.onerror = () => reject(new ConversionError("network", "The connection dropped. Check your internet and try again."));
    xhr.onabort = () => reject(new DOMException("Cancelled", "AbortError"));
    xhr.onload = () => resolve(xhr);
    signal.addEventListener("abort", () => xhr.abort());
    xhr.send(body);
  });
}

async function resultOf(xhr: XMLHttpRequest) {
  const response = xhr.response as Blob;
  if (xhr.status === 200) return response;
  let error = new ConversionError("failed", "Something went wrong on our side. Try again in a minute.");
  try {
    const { code, message } = JSON.parse(await response.text());
    if (code && message) error = new ConversionError(code, message);
  } catch {
    // Not one of our own messages, so keep the general one.
  }
  throw error;
}

/** Uploads a file and resolves with the result. Large files go through storage where the host needs it. */
export async function convertFile(tool: string, body: Blob, options: Options) {
  const convert = `/api/convert/${tool}`;
  if (!STORAGE_ABOVE_MB || body.size <= STORAGE_ABOVE_MB * 1024 * 1024)
    return resultOf(await send("POST", convert, body, options));

  const quiet = { ...options, onUpload: () => {} };
  const { id, url } = JSON.parse(await (await resultOf(await send("POST", "/api/upload", null, quiet))).text());
  const stored = await send("PUT", url, body, options);
  if (stored.status < 200 || stored.status > 299)
    throw new ConversionError("upload_failed", "The upload didn't go through. Try again.");
  options.onUpload(1);
  return resultOf(await send("POST", `${convert}?upload=${id}`, null, quiet));
}
