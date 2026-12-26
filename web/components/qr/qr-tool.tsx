"use client";

import { useEffect, useMemo, useState } from "react";
import { track } from "@/lib/analytics";
import {
  buildPayload, colorProblem, type Correction, correctionFor, DENSE_ABOVE, PRESETS, type QrContent, textPageSite, textPageUrl,
} from "@/lib/qr";
import { SITE } from "@/lib/site";
import { useObjectUrl } from "../convert/result";
import { useLocale, useText } from "../text";
import { Choices } from "./choices";
import { ContentForm, EMPTY } from "./content-form";
import { type Picture, PictureForm } from "./picture-form";
import { type QrInput, renderSvg, scans, SIZE, toPng } from "./render";
import { StyleForm } from "./style-form";

const EXAMPLE = "https://example.com";
const TEXT_PAGE_BASE = { en: "", vi: "/vi" };

type Output = {
  /** What this code was made from. It's out of date once this differs from the current input. */
  input: QrInput;
  svg: Blob | null;
  preview: Blob | null;
  dots: number;
  status: "checking" | "scans" | "unreadable" | "too-long";
};

export function QrTool() {
  const locale = useLocale();
  const { qr: text, convert: { download } } = useText();
  const [type, setType] = useState<QrContent["type"]>("link");
  const [contents, setContents] = useState<typeof EMPTY>(EMPTY);
  const [asPage, setAsPage] = useState(true);
  const [style, setStyle] = useState(PRESETS[1].style);
  const [margin, setMargin] = useState(0.1);
  const [correction, setCorrection] = useState<Correction>("auto");
  const [picture, setPicture] = useState<Picture | null>(null);
  const [size, setSize] = useState(1000);
  const [output, setOutput] = useState<Output | null>(null);

  const site = textPageSite(SITE.url, typeof window === "undefined" ? SITE.url : window.location.origin);
  const plain = buildPayload(contents[type]);
  const payload = plain && type === "text" && asPage ? textPageUrl(site.url + TEXT_PAGE_BASE[locale], plain) : plain;

  const input = useMemo<QrInput>(() => {
    const data = payload || EXAMPLE;
    return { data, style, margin, correction: correctionFor(correction, data, Boolean(picture)), picture };
  }, [payload, style, margin, correction, picture]);

  // An older code must never be shown as finished or downloaded as if it held the new content.
  const current = output?.input === input ? output : null;
  const status = current?.status ?? "checking";
  const url = useObjectUrl(output?.preview ?? null);
  const colors = colorProblem([style.color, style.cornerColor, ...(style.color2 ? [style.color2] : [])], style.background);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const { svg, dots } = await renderSvg(input);
        const preview = await toPng(svg, SIZE);
        if (!active) return;
        setOutput({ input, svg, preview, dots, status: "checking" });
        const ok = await scans(svg, input.data).catch(() => false);
        if (active) setOutput({ input, svg, preview, dots, status: ok ? "scans" : "unreadable" });
      } catch {
        if (active) setOutput({ input, svg: null, preview: null, dots: 0, status: "too-long" });
      }
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [input]);

  const ready = Boolean(payload && current?.svg);

  const save = async (format: "png" | "svg") => {
    if (!current?.svg) return;
    const blob = format === "svg" ? current.svg : await toPng(current.svg, size);
    if (!blob) return;
    const href = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href, download: `qr-code.${format}` }).click();
    setTimeout(() => URL.revokeObjectURL(href), 10_000);
    track("tool_download", { tool: "qr-code-generator", format });
  };

  const dense = (current?.dots ?? 0) > DENSE_ABOVE;
  const problem =
    status === "too-long"
      ? "tooLong"
      : (colors ?? (status === "unreadable" ? "unreadable" : dense ? "dense" : null));

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="sheet grid min-w-0 gap-10 p-5 sm:p-8">
        <ContentForm
          content={contents[type]}
          onType={setType}
          onChange={(content) => setContents((all) => ({ ...all, [content.type]: content }))}
          textOptions={
            <div>
              <Choices
                label={text.onScan}
                value={asPage ? "page" : "plain"}
                options={[["page", text.asPage], ["plain", text.plain]]}
                onChange={(v) => setAsPage(v === "page")}
              />
              <p className="mt-2 text-[15px] text-muted">
                {!asPage
                  ? text.plainNote
                  : site.reachable
                    ? text.pageNote
                    : text.localNote}
              </p>
            </div>
          }
        />
        <PictureForm picture={picture} onChange={setPicture} />
        <StyleForm style={style} onChange={setStyle} />
        <fieldset>
          <legend className="legend">{text.tuning}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[15px] font-medium">{text.resistance}</span>
              <select
                className="field disabled:bg-desk"
                value={picture ? "H" : correction}
                disabled={Boolean(picture)}
                onChange={(e) => setCorrection(e.target.value as Correction)}
              >
                <option value="auto">{text.levels.auto}</option>
                <option value="L">{text.levels.L}</option>
                <option value="M">{text.levels.M}</option>
                <option value="Q">{text.levels.Q}</option>
                <option value="H">{text.levels.H}</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[15px] font-medium">{text.margin}</span>
              <select className="field" value={margin} onChange={(e) => setMargin(Number(e.target.value))}>
                <option value={0.04}>{text.margins.narrow}</option>
                <option value={0.1}>{text.margins.standard}</option>
                <option value={0.15}>{text.margins.wide}</option>
              </select>
            </label>
          </div>
        </fieldset>
      </div>

      <div className="sheet p-5 sm:p-8 lg:sticky lg:top-6">
        <div className="mx-auto mt-4 aspect-square max-w-80 overflow-hidden rounded-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url && <img src={url} alt={text.codeAlt} className={`size-full ${payload && current ? "" : "opacity-40"}`} />}
        </div>
        <p role="status" className={`mt-3 min-h-14 text-[15px] ${problem ? "font-medium text-alert" : "text-muted"}`}>
          {(problem && text.problems[problem]) ??
            (!payload
              ? text.example
              : status === "scans"
                ? text.passed
                : text.checking)}
        </p>
        <label className="mt-2 block">
          <span className="mb-1 block text-[15px] font-medium">{text.pngSize}</span>
          <select className="field" value={size} onChange={(e) => setSize(Number(e.target.value))}>
            {[1000, 2000, 4000].map((s) => (
              <option key={s} value={s}>{s} × {s} px</option>
            ))}
          </select>
        </label>
        <div className="mt-4 grid gap-2.5">
          <button type="button" className="btn-main text-lg" disabled={!ready} onClick={() => save("png")}>{download("PNG")}</button>
          <button type="button" className="btn-plain" disabled={!ready} onClick={() => save("svg")}>{download("SVG")}</button>
        </div>
      </div>
    </div>
  );
}
