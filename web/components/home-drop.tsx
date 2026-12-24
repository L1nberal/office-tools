"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { handOff } from "@/lib/handoff";
import { MAX_FILE_MB } from "@/lib/site";
import { CONVERTERS, toolsFor } from "@/lib/tools";
import { DropZone } from "./drop-zone";
import { SheetPair } from "./file-sheet";

const accept = [...new Set(CONVERTERS.flatMap((t) => t.convert.extensions))].map((e) => `.${e}`).join(",");

export function HomeDrop() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);

  if (!file)
    return <DropZone accept={accept} label="Choose a file" hint={`PDF, DOCX, MD, JPG, PNG or WebP, up to ${MAX_FILE_MB} MB`} onFile={setFile} />;

  const options = toolsFor(file.name);
  return (
    <div className="min-h-64 rounded-2xl border border-line bg-white p-6" aria-live="polite">
      <p className="filename font-semibold break-all">{file.name}</p>
      <p className="text-muted">
        {options.length ? "What would you like to do with it?" : "None of the tools can open this kind of file."}
      </p>
      <div className="mt-4 grid gap-2">
        {options.map((t) => (
          <button
            key={t.slug}
            type="button"
            className="flex cursor-pointer items-center gap-4 rounded-xl border border-line p-3 text-left font-semibold hover:border-ink"
            onClick={() => {
              handOff(file);
              router.push(`/${t.slug}`);
            }}
          >
            <SheetPair tool={t} className="w-8" />
            {t.name}
          </button>
        ))}
      </div>
      <button type="button" className="mt-4 cursor-pointer font-semibold text-brand underline" onClick={() => setFile(null)}>
        Choose a different file
      </button>
    </div>
  );
}
