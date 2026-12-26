"use client";

import { useId, useState } from "react";
import { useText } from "./text";

/** A file picker that also takes a dropped file. */
export function DropZone({ accept, label, hint, onFile }: {
  accept: string;
  label: string;
  hint: string;
  onFile: (file: File) => void;
}) {
  const text = useText().drop;
  const id = useId();
  const [over, setOver] = useState(false);
  return (
    <label
      htmlFor={id}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const file = e.dataTransfer.files[0];
        if (file) onFile(file);
      }}
      className={`sheet group flex min-h-72 cursor-pointer flex-col items-center justify-center p-6 text-center focus-within:outline-3 focus-within:outline-offset-4 focus-within:outline-ink ${over ? "scale-[1.02]" : ""}`}
    >
      <input
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onFile(file);
        }}
      />
      <span className="btn-main text-lg group-hover:bg-brand">{label}</span>
      <span className="mt-3 hidden text-muted sm:block">{over ? text.over : text.or}</span>
      <span className="mt-3 text-sm text-muted">{hint}</span>
    </label>
  );
}
