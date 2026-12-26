import type { Format, Tool } from "@/lib/tools";

export const FORMAT_COLORS: Record<Format, string> = {
  PDF: "#b3261e",
  DOCX: "#1f56b0",
  MD: "#4a4560",
  JPG: "#a15c00",
  PNG: "#7b3a9e",
  QR: "#17132b",
  URL: "#2d3fe0",
};

/** A sheet of paper with a folded corner, labeled with its format. Decorative. */
export function FileSheet({ format, className = "w-12" }: { format: Format; className?: string }) {
  const color = FORMAT_COLORS[format];
  return (
    <svg viewBox="0 0 48 60" className={className} aria-hidden="true">
      <path d="M2 5a3 3 0 0 1 3-3h27l14 14v39a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z" fill="#fff" stroke={color} strokeWidth="2.500" />
      <path d="M32 2v11a3 3 0 0 0 3 3h11z" fill={color} />
      <text x="24" y="44" textAnchor="middle" fontSize={format.length > 3 ? 12.5 : 15} fontWeight="800" fill={color}>
        {format}
      </text>
    </svg>
  );
}

export function SheetPair({ tool, className = "w-10" }: { tool: Pick<Tool, "from" | "to">; className?: string }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      <FileSheet format={tool.from} className={className} />
      <svg viewBox="0 0 16 16" className="w-4 text-muted" aria-hidden="true">
        <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
      <FileSheet format={tool.to} className={className} />
    </span>
  );
}
