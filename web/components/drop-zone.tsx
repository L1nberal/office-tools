"use client";

import { useId, useState } from "react";

/** A file picker that also takes a dropped file. */
export function DropZone({ accept, label, hint, onFile }: {
  accept: string;
  label: string;
  hint: string;
  onFile: (file: File) => void;
}) {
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
      className={`flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand ${
        over ? "border-brand bg-brand-soft" : "border-[#9db0a7] bg-white hover:border-brand"
      }`}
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
      <span className="btn-main text-lg">{label}</span>
      <span className="mt-3 hidden text-muted sm:block">or drop it here</span>
      <span className="mt-3 text-sm text-muted">{hint}</span>
    </label>
  );
}
