"use client";

import { useEffect, useState } from "react";
import { PRESETS, type QrStyle } from "@/lib/qr";
import { useText } from "../text";
import { useObjectUrl } from "../convert/result";
import { renderSvg, SIZE, toPng } from "./render";

function PresetPreview({ style }: { style: QrStyle }) {
  const [image, setImage] = useState<Blob | null>(null);
  const url = useObjectUrl(image);
  useEffect(() => {
    let current = true;
    renderSvg({ data: "HELLO", style, margin: 0.1, correction: "M" })
      .then(({ svg }) => toPng(svg, SIZE))
      .then((png) => current && setImage(png));
    return () => {
      current = false;
    };
  }, [style]);
  return (
    <span className="block aspect-square overflow-hidden rounded-md" style={{ background: style.background }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && <img src={url} alt="" className="size-full" />}
    </span>
  );
}

function Select<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[15px] font-medium">{label}</span>
      <select className="field" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>{text}</option>
        ))}
      </select>
    </label>
  );
}

const optionsOf = <T extends string>(names: Record<T, string>) => Object.entries(names) as [T, string][];

function Color({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-[#8f8ba3] bg-white px-3 text-[15px] font-medium">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="size-7 cursor-pointer" />
      {label}
    </label>
  );
}

export function StyleForm({ style, onChange }: { style: QrStyle; onChange: (style: QrStyle) => void }) {
  const text = useText().qr;
  const set = (patch: Partial<QrStyle>) => onChange({ ...style, ...patch });
  return (
    <>
      <fieldset>
        <legend className="legend">{text.style}</legend>
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              aria-pressed={style === p.style}
              onClick={() => onChange(p.style)}
              className="cursor-pointer rounded-lg p-1.5 text-sm font-medium hover:bg-desk aria-pressed:bg-ink aria-pressed:text-white"
            >
              <PresetPreview style={p.style} />
              <span className="mt-1 block truncate">{text.presets[p.name]}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="legend">{text.shapeAndColor}</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <Select
            label={text.dots}
            value={style.dots}
            onChange={(dots) => set({ dots })}
            options={optionsOf(text.dotShapes)}
          />
          <Select
            label={text.frames}
            value={style.corners}
            onChange={(corners) => set({ corners })}
            options={optionsOf(text.frameShapes)}
          />
          <Select
            label={text.centers}
            value={style.centers}
            onChange={(centers) => set({ centers })}
            options={optionsOf(text.centerShapes)}
          />
          <Color label={text.dotColor} value={style.color} onChange={(color) => set({ color })} />
          <Color label={text.cornerColor} value={style.cornerColor} onChange={(cornerColor) => set({ cornerColor })} />
          <Color label={text.backgroundColor} value={style.background} onChange={(background) => set({ background })} />
          <Select
            label={text.gradient}
            value={style.color2 ? style.gradient : "none"}
            onChange={(v) => set(v === "none" ? { color2: null } : { gradient: v, color2: style.color2 ?? "#0a6e6e" })}
            options={optionsOf(text.gradients)}
          />
          {style.color2 && (
            <div className="self-end">
              <Color label={text.secondColor} value={style.color2} onChange={(color2) => set({ color2 })} />
            </div>
          )}
        </div>
      </fieldset>
    </>
  );
}
