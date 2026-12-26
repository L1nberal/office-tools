import { ogImage, ogSize } from "@/lib/og";
import { getTool } from "@/lib/tools";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Công cụ tạo mã QR";

export default function Image() {
  const tool = getTool("qr-code-generator", "vi");
  return ogImage(tool.heading, [tool.from, tool.to], tool.color);
}
