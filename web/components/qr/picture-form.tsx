"use client";

import { useId, useState } from "react";
import { useText } from "../text";
import { Choices } from "./choices";
import { loadPicture, type PictureShape, shapePicture } from "./picture";

export type Picture = { image: HTMLImageElement; shape: PictureShape; size: number; url: string };

export function PictureForm({ picture, onChange }: { picture: Picture | null; onChange: (picture: Picture | null) => void }) {
  const text = useText().qr;
  const id = useId();
  const [error, setError] = useState(false);
  const [over, setOver] = useState(false);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    try {
      const image = await loadPicture(file);
      const { shape, size } = picture ?? { shape: "rounded" as const, size: 0.35 };
      onChange({ image, shape, size, url: shapePicture(image, shape) });
      setError(false);
    } catch {
      setError(true);
    }
  };

  return (
    <fieldset>
      <legend className="legend">{text.picture}</legend>
      <input
        id={id}
        type="file"
        accept="image/png,image/jpeg,image/svg+xml,image/webp"
        className="peer sr-only"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div
        className="grid items-center gap-5 sm:grid-cols-[auto_1fr]"
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          pick(e.dataTransfer.files[0]);
        }}
      >
        <label htmlFor={id} className={`picture-well ${over ? "bg-brand-soft" : "bg-desk"}`}>
          {picture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picture.url} alt={text.pictureAlt} className="max-h-24 max-w-24" />
          ) : (
            <svg viewBox="0 0 48 48" className="w-14" aria-hidden="true">
              <rect x="4" y="8" width="40" height="32" rx="4" fill="#fff" />
              <circle cx="15" cy="18" r="4" fill="#ffc933" />
              <path d="M4 36l12-12 8 8 8-10 12 14v0a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#2d3fe0" />
            </svg>
          )}
          <span className="font-semibold underline">{picture ? text.changePicture : text.addPicture}</span>
        </label>
        {picture ? (
          <div className="grid gap-4">
            <Choices
              label={text.shape}
              value={picture.shape}
              options={[["original", text.shapes.original], ["rounded", text.shapes.rounded], ["circle", text.shapes.circle]]}
              onChange={(shape) => onChange({ ...picture, shape, url: shapePicture(picture.image, shape) })}
            />
            <div className="flex flex-wrap items-end justify-between gap-4">
              <Choices
                label={text.size}
                value={picture.size}
                options={[[0.22, text.sizes.small], [0.35, text.sizes.medium], [0.5, text.sizes.large]]}
                onChange={(size) => onChange({ ...picture, size })}
              />
              <button type="button" className="btn-plain" onClick={() => onChange(null)}>{text.removePicture}</button>
            </div>
          </div>
        ) : (
          <p className="text-muted">{text.pictureHint}</p>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 font-medium text-alert">
          {text.pictureError}
        </p>
      )}
    </fieldset>
  );
}
