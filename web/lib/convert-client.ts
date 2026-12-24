export class ConversionError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

/** Uploads a file and resolves with the result. XHR, because fetch can't report upload progress. */
export function convertFile(tool: string, body: Blob, options: { signal: AbortSignal; onUpload: (fraction: number) => void }) {
  return new Promise<Blob>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const offline = () => reject(new ConversionError("network", "The connection dropped. Check your internet and try again."));
    xhr.open("POST", `/api/convert/${tool}`);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.responseType = "blob";
    xhr.upload.onprogress = (e) => e.lengthComputable && options.onUpload(e.loaded / e.total);
    xhr.onerror = offline;
    xhr.onabort = () => reject(new DOMException("Cancelled", "AbortError"));
    xhr.onload = async () => {
      if (xhr.status === 200) return resolve(xhr.response);
      try {
        const { code, message } = JSON.parse(await (xhr.response as Blob).text());
        reject(new ConversionError(code, message));
      } catch {
        reject(new ConversionError("failed", "Something went wrong on our side. Try again in a minute."));
      }
    };
    options.signal.addEventListener("abort", () => xhr.abort());
    xhr.send(body);
  });
}
