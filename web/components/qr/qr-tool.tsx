"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { buildPayload, colorProblem, PRESETS, type QrContent } from "@/lib/qr";
import { useObjectUrl } from "../convert/result";
import { ContentForm, EMPTY } from "./content-form";
import { renderSvg, scans, SIZE, toPng } from "./render";
import { StyleForm } from "./style-form";

const EXAMPLE = "https://example.com";

type Output = { svg: Blob | null; preview: Blob | null; status: "checking" | "scans" | "unreadable" | "too-long" };

export function QrTool() {
  const [type, setType] = useState<QrContent["type"]>("link");
  const [contents, setContents] = useState<typeof EMPTY>(EMPTY);
  const [style, setStyle] = useState(PRESETS[1].style);
  const [margin, setMargin] = useState(0.1);
  const [correction, setCorrection] = useState<"L" | "M" | "Q" | "H">("M");
  const [logo, setLogo] = useState<string | null>(null);
  const [logoError, setLogoError] = useState(false);
  const [size, setSize] = useState(1000);
  const [output, setOutput] = useState<Output>({ svg: null, preview: null, status: "checking" });
  const logoInput = useRef<HTMLInputElement>(null);

  const payload = buildPayload(contents[type]);
  const url = useObjectUrl(output.preview);
  const colors = colorProblem([style.color, style.cornerColor, ...(style.color2 ? [style.color2] : [])], style.background);

  useEffect(() => {
    let current = true;
    const data = payload || EXAMPLE;
    const timer = setTimeout(async () => {
      let svg: Blob;
      try {
        svg = await renderSvg({ data, style, margin, correction: logo ? "H" : correction, logo });
      } catch {
        if (current) setOutput({ svg: null, preview: null, status: "too-long" });
        return;
      }
      const preview = await toPng(svg, SIZE);
      if (!current) return;
      setOutput({ svg, preview, status: "checking" });
      const ok = await scans(svg, data).catch(() => false);
      if (current) setOutput({ svg, preview, status: ok ? "scans" : "unreadable" });
    }, 150);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [payload, style, margin, correction, logo]);

  const pickLogo = async (file: File | undefined) => {
    if (!file) return;
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
    const image = new Image();
    image.src = dataUrl;
    const ok = file.size <= 5 * 1024 * 1024 && (await image.decode().then(() => true, () => false));
    setLogoError(!ok);
    if (ok) setLogo(dataUrl);
  };

  const save = async (format: "png" | "svg") => {
    if (!output.svg) return;
    const blob = format === "svg" ? output.svg : await toPng(output.svg, size);
    if (!blob) return;
    const href = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href, download: `qr-code.${format}` }).click();
    setTimeout(() => URL.revokeObjectURL(href), 10_000);
    track("tool_download", { tool: "qr-code-generator", format });
  };

  const ready = Boolean(payload && output.svg);
  const problem =
    output.status === "too-long"
      ? "That's too much content for one QR code. Shorten it, or choose lower damage resistance."
      : (colors ??
        (output.status === "unreadable"
          ? "Our scan test couldn't read this design. Try simpler dots, a wider margin or stronger colors."
          : null));

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="grid min-w-0 gap-8 rounded-2xl border border-line bg-white p-4 sm:p-6">
        <ContentForm
          content={contents[type]}
          onType={setType}
          onChange={(content) => setContents((all) => ({ ...all, [content.type]: content }))}
        />
        <StyleForm style={style} onChange={setStyle} />
        <fieldset>
          <legend className="mb-3 text-lg font-bold">Logo and size</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <span className="mb-1 block text-[15px] font-medium">Logo</span>
              <input
                ref={logoInput}
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                aria-label="Logo image"
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                  pickLogo(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {logo ? (
                <button type="button" className="btn-plain w-full" onClick={() => setLogo(null)}>Remove logo</button>
              ) : (
                <button type="button" className="btn-plain w-full" onClick={() => logoInput.current?.click()}>Add a logo</button>
              )}
              {logoError && <p role="alert" className="mt-1 text-sm text-alert">Choose a PNG, JPG, SVG or WebP under 5 MB.</p>}
            </div>
            <label className="block">
              <span className="mb-1 block text-[15px] font-medium">Damage resistance</span>
              <select
                className="field disabled:bg-desk"
                value={logo ? "H" : correction}
                disabled={Boolean(logo)}
                onChange={(e) => setCorrection(e.target.value as typeof correction)}
              >
                <option value="L">Low, fewest dots</option>
                <option value="M">Medium</option>
                <option value="Q">High</option>
                <option value="H">Highest</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[15px] font-medium">Margin</span>
              <select className="field" value={margin} onChange={(e) => setMargin(Number(e.target.value))}>
                <option value={0.04}>Narrow</option>
                <option value={0.1}>Standard</option>
                <option value={0.15}>Wide</option>
              </select>
            </label>
          </div>
        </fieldset>
      </div>

      <div className="rounded-2xl border border-line bg-white p-4 sm:p-6 lg:sticky lg:top-6">
        <div className="mx-auto aspect-square max-w-80 overflow-hidden rounded-xl border border-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url && <img src={url} alt="Your QR code" className={`size-full ${payload ? "" : "opacity-40"}`} />}
        </div>
        <p role="status" className={`mt-3 min-h-14 text-[15px] ${problem ? "font-medium text-alert" : "text-muted"}`}>
          {problem ??
            (!payload
              ? "This is an example. Add your content to make your own."
              : output.status === "scans"
                ? "Scan test passed. Try it with your phone too."
                : "Checking that it scans…")}
        </p>
        <label className="mt-2 block">
          <span className="mb-1 block text-[15px] font-medium">PNG size</span>
          <select className="field" value={size} onChange={(e) => setSize(Number(e.target.value))}>
            {[1000, 2000, 4000].map((s) => (
              <option key={s} value={s}>{s} × {s} px</option>
            ))}
          </select>
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button type="button" className="btn-main" disabled={!ready} onClick={() => save("png")}>Download PNG</button>
          <button type="button" className="btn-plain" disabled={!ready} onClick={() => save("svg")}>Download SVG</button>
        </div>
      </div>
    </div>
  );
}
