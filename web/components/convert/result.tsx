"use client";

import { useEffect, useState } from "react";
import { track } from "@/lib/analytics";
import { formatBytes, withExtension } from "@/lib/format";
import type { Converter } from "@/lib/tools";
import { FileSheet } from "../file-sheet";
import { PhotoPicker } from "./photo-picker";

export function useObjectUrl(blob: Blob | null) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) return;
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

export function DownloadButton({ blob, name, tool }: { blob: Blob | null; name: string; tool: string }) {
  const url = useObjectUrl(blob);
  const extension = name.split(".").pop() ?? "";
  if (!url || !blob) return <span className="btn-main opacity-50">Preparing…</span>;
  return (
    <a href={url} download={name} className="btn-main text-lg" onClick={() => track("tool_download", { tool, format: extension })}>
      Download {extension.toUpperCase()}
    </a>
  );
}

export function Result({ tool, source, upload, result, onReset }: {
  tool: Converter;
  source: File;
  /** What was sent to the server: for photos, a smaller copy. */
  upload: Blob;
  result: Blob;
  onReset: () => void;
}) {
  const zipped = result.type === "application/zip";
  const name = withExtension(source.name, zipped ? "zip" : tool.convert.outputExtension);
  const again = <button type="button" className="btn-plain" onClick={onReset}>Convert another</button>;

  if (tool.slug === "remove-background") return <PhotoPicker source={source} upload={upload} cutout={result} name={name} again={again} />;

  return (
    <div className="sheet p-6 pr-10 sm:p-8 sm:pr-12">
      <div className="flex flex-wrap items-center gap-5" role="status">
        <FileSheet format={tool.to} className="w-14" />
        <div className="min-w-0 flex-1 basis-52">
          <p className="filename text-lg font-semibold break-words">{name}</p>
          <p className="text-muted">
            Ready, {formatBytes(result.size)}
            {zipped && ". Your document has pictures, so they're packed with the text."}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <DownloadButton blob={result} name={name} tool={tool.slug} />
          {again}
        </div>
      </div>
      {tool.slug === "word-to-markdown" && !zipped && <MarkdownPreview result={result} />}
    </div>
  );
}

function MarkdownPreview({ result }: { result: Blob }) {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState<"yes" | "failed">();
  useEffect(() => {
    let current = true;
    result.text().then((t) => current && setText(t));
    return () => {
      current = false;
    };
  }, [result]);
  return (
    <div className="mt-6">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="font-semibold">Preview</h2>
        <button
          type="button"
          className="btn-plain"
          onClick={() => navigator.clipboard.writeText(text).then(() => setCopied("yes"), () => setCopied("failed"))}
        >
          <span aria-live="polite">{copied === "yes" ? "Copied" : copied ? "Couldn't copy" : "Copy Markdown"}</span>
        </button>
      </div>
      <pre tabIndex={0} className="max-h-96 overflow-auto rounded-xl bg-desk p-4 font-mono text-sm whitespace-pre-wrap">
        {text.length > 100_000 ? `${text.slice(0, 100_000)}\n\n… Download the file to see the rest.` : text}
      </pre>
    </div>
  );
}
