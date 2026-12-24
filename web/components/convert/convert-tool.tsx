"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { ConversionError, convertFile } from "@/lib/convert-client";
import { formatBytes } from "@/lib/format";
import { takeHandedOff } from "@/lib/handoff";
import { applyCutout, shrinkForUpload } from "@/lib/photo";
import { MAX_FILE_MB, MAX_PHOTO_MB } from "@/lib/site";
import { type Converter, getTool } from "@/lib/tools";
import { DropZone } from "../drop-zone";
import { FileSheet } from "../file-sheet";
import { MarkdownInput } from "./markdown-input";
import { Result } from "./result";

type State =
  | { step: "idle"; error?: string }
  | { step: "working"; file: File; uploaded: number }
  | { step: "done"; file: File; result: Blob };

export function ConvertTool({ slug }: { slug: string }) {
  const tool = getTool(slug) as Converter;
  const photo = slug === "remove-background";
  const maxMb = photo ? MAX_PHOTO_MB : MAX_FILE_MB;
  const { extensions, accept, pick, working, paste } = tool.convert;
  const [state, setState] = useState<State>({ step: "idle" });
  const [draft, setDraft] = useState("");
  const running = useRef<AbortController | null>(null);

  const start = useCallback(
    async (file: File) => {
      const fail = (error: string) => setState({ step: "idle", error });
      const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (["heic", "heif"].includes(extension) && photo)
        return fail("HEIC photos aren't supported yet. Export the photo as JPG first.");
      if (extension === "doc" && extensions.includes("docx"))
        return fail("This is an older .doc file. Open it in Word, save it as .docx, then try again.");
      if (!extensions.includes(extension))
        return fail(`This tool opens ${extensions.map((e) => `.${e}`).join(", ")} files. ${file.name} is a different kind.`);
      if (file.size > maxMb * 1024 * 1024)
        return fail(`This file is ${formatBytes(file.size)}. Files can be up to ${maxMb} MB.`);

      const controller = new AbortController();
      running.current = controller;
      setState({ step: "working", file, uploaded: 0 });
      track("tool_start", { tool: slug });
      try {
        const upload = photo ? await shrinkForUpload(file) : file;
        if (running.current !== controller) return;
        const converted = await convertFile(slug, upload, {
          signal: controller.signal,
          onUpload: (uploaded) => running.current === controller && setState({ step: "working", file, uploaded }),
        });
        const result = photo ? await applyCutout(file, converted) : converted;
        if (running.current !== controller) return;
        track("tool_success", { tool: slug });
        setState({ step: "done", file, result });
      } catch (e) {
        if (running.current !== controller) return;
        if (e instanceof ConversionError) {
          track("tool_error", { tool: slug, reason: e.code });
          fail(e.message);
        } else setState({ step: "idle" });
      }
    },
    [slug, extensions, photo, maxMb],
  );

  useEffect(() => {
    const file = takeHandedOff();
    // Starting the hand-off is a one-time reaction to arriving on this page.
    if (file) queueMicrotask(() => start(file));
  }, [start]);

  const reset = () => {
    const controller = running.current;
    running.current = null;
    controller?.abort();
    setState({ step: "idle" });
  };

  if (state.step === "done")
    return <Result tool={tool} source={state.file} result={state.result} onReset={reset} />;

  if (state.step === "working") {
    const uploading = state.uploaded < 1;
    return (
      <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-line bg-white p-6 text-center" role="status">
        <FileSheet format={tool.to} className="w-14" />
        <p className="mt-4 text-lg font-semibold">{uploading ? "Uploading" : working}…</p>
        <p className="filename max-w-full truncate text-muted">{state.file.name}</p>
        <div className="mt-4 h-2 w-full max-w-sm overflow-hidden rounded-full bg-desk">
          {uploading ? (
            <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(4, state.uploaded * 100)}%` }} />
          ) : (
            <div className="working-bar h-full w-1/3 rounded-full bg-brand" />
          )}
        </div>
        <button type="button" className="btn-plain mt-5" onClick={reset}>Cancel</button>
      </div>
    );
  }

  return (
    <div>
      {state.error && (
        <p role="alert" className="mb-4 rounded-xl border border-alert bg-alert-soft p-4 font-medium text-alert">
          {state.error}
        </p>
      )}
      {paste && <MarkdownInput draft={draft} onDraft={setDraft} onConvert={start} />}
      <DropZone
        accept={accept}
        label={pick}
        hint={`${extensions.map((e) => e.toUpperCase()).join(", ")} up to ${maxMb} MB. Deleted right after converting.`}
        onFile={start}
      />
    </div>
  );
}
