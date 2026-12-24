"use client";

import { useEffect, useState } from "react";
import { DownloadButton, useObjectUrl } from "./result";

async function onColor(image: Blob, color: string) {
  const bitmap = await createImageBitmap(image);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d")!;
  context.fillStyle = color;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
}

export function Cutout({ source, result, name, again }: { source: File; result: Blob; name: string; again: React.ReactNode }) {
  const [color, setColor] = useState<string | null>(null);
  const [painted, setPainted] = useState<{ color: string; blob: Blob | null }>();
  const before = useObjectUrl(source);
  const after = useObjectUrl(result);

  useEffect(() => {
    if (!color) return;
    let current = true;
    const timer = setTimeout(() => {
      onColor(result, color).catch(() => null).then((blob) => current && setPainted({ color, blob }));
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [color, result]);

  const ready = painted?.color === color;
  const failed = Boolean(color) && ready && !painted?.blob;
  const download = !color || failed ? result : ready ? (painted?.blob ?? null) : null;
  const swatch = (value: string | null, label: string, className = "", style?: React.CSSProperties) => (
    <button
      type="button"
      aria-pressed={color === value}
      onClick={() => setColor(value)}
      className="flex cursor-pointer items-center gap-2 rounded-lg border-2 border-line bg-white px-3 py-2 aria-pressed:border-brand"
    >
      <span className={`size-6 rounded border border-line ${className}`} style={style} />
      {label}
    </button>
  );

  return (
    <div className="rounded-2xl border border-line bg-white p-4 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2" role="status">
        {(["Original", "Background removed"] as const).map((label, i) => (
          <figure key={label} className="min-w-0">
            <div
              className={`flex h-72 items-center justify-center overflow-hidden rounded-xl border border-line sm:h-96 ${i && !color ? "checkerboard" : ""}`}
              style={i && color ? { background: color } : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i ? after : before} alt={label} className="max-h-full max-w-full" />
            </div>
            <figcaption className="mt-1 text-sm text-muted">{label}</figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-5">
        <fieldset>
          <legend className="mb-2 font-semibold">Background</legend>
          <div className="flex flex-wrap gap-2">
            {swatch(null, "Transparent", "checkerboard")}
            {swatch("#ffffff", "White", "", { background: "#fff" })}
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border-2 border-line px-3 py-2 has-checked:border-brand">
              <input
                type="color"
                value={color ?? "#2f80ed"}
                onChange={(e) => setColor(e.target.value)}
                className="size-6 cursor-pointer"
              />
              Color
            </label>
          </div>
          {failed && (
            <p role="alert" className="mt-2 text-sm text-alert">
              This photo is too large for your browser to recolor. The download is the transparent version.
            </p>
          )}
        </fieldset>
        <div className="flex flex-wrap gap-3">
          <DownloadButton blob={download} name={withoutOverwriting(name)} tool="remove-background" />
          {again}
        </div>
      </div>
    </div>
  );
}

const withoutOverwriting = (name: string) => name.replace(/\.png$/, "-cutout.png");
