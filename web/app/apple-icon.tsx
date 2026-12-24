import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#08693f" }}>
      <svg width="140" height="140" viewBox="4 4 40 40">
        <path d="M14 9h14l8 8v22H14z" fill="#fff" />
        <path d="M28 9l8 8h-8z" fill="#9fd4b8" />
        <path d="M19 28h9m-3.500-4l4 4-4 4" fill="none" stroke="#08693f" strokeWidth="3" />
      </svg>
    </div>,
    size,
  );
}
