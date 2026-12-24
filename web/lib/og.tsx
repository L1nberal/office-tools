import { ImageResponse } from "next/og";
import { FORMAT_COLORS } from "@/components/file-sheet";
import { SITE } from "./site";
import type { Format } from "./tools";

export const ogSize = { width: 1200, height: 630 };

function Sheet({ format }: { format: Format }) {
  const color = FORMAT_COLORS[format];
  return (
    <div style={{ position: "relative", display: "flex", width: 192, height: 240 }}>
      <svg width="192" height="240" viewBox="0 0 48 60" style={{ position: "absolute" }}>
        <path d="M2 5a3 3 0 0 1 3-3h27l14 14v39a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z" fill="#fff" stroke={color} strokeWidth="2" />
        <path d="M32 2v11a3 3 0 0 0 3 3h11z" fill={color} />
      </svg>
      <div style={{ display: "flex", width: "100%", marginTop: 118, justifyContent: "center", fontSize: 54, color }}>{format}</div>
    </div>
  );
}

export function ogImage(heading: string, formats: Format[]) {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#eef3f0", color: "#13201b" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        {formats.map((f) => (
          <Sheet key={f} format={f} />
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 72, lineHeight: 1.1, letterSpacing: -2 }}>{heading}</div>
        <div style={{ marginTop: 20, fontSize: 34, color: "#08693f" }}>{SITE.name}</div>
      </div>
    </div>,
    ogSize,
  );
}
