"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { handOff } from "@/lib/handoff";
import { MAX_FILE_MB } from "@/lib/site";
import type { Tool } from "@/lib/tools";
import { DropZone } from "./drop-zone";
import { SheetPair } from "./file-sheet";
import { useText } from "./text";

type HomeTool = Pick<Tool, "slug" | "path" | "name" | "color" | "from" | "to"> & { extensions: string[] };

export function HomeDrop({ tools }: { tools: HomeTool[] }) {
  const text = useText().homeDrop;
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);

  if (!file) {
    const accept = [...new Set(tools.flatMap((t) => t.extensions))].map((e) => `.${e}`).join(",");
    return <DropZone accept={accept} label={text.pick} hint={text.hint(MAX_FILE_MB)} onFile={setFile} />;
  }

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const options = tools.filter((t) => t.extensions.includes(extension));
  return (
    <div className="sheet min-h-72 p-6 pr-10" aria-live="polite">
      <p className="filename font-semibold break-all">{file.name}</p>
      <p className="text-muted">
        {options.length ? text.choose : text.none}
      </p>
      <div className="mt-4 grid gap-2">
        {options.map((t) => (
          <button
            key={t.slug}
            type="button"
            className="flex cursor-pointer items-center gap-4 rounded-lg p-3 text-left font-semibold hover:underline"
            style={{ background: t.color }}
            onClick={() => {
              handOff(file);
              router.push(t.path);
            }}
          >
            <SheetPair tool={t} className="w-8" />
            {t.name}
          </button>
        ))}
      </div>
      <button type="button" className="mt-4 cursor-pointer font-semibold underline" onClick={() => setFile(null)}>
        {text.other}
      </button>
    </div>
  );
}
