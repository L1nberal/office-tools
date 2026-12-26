import { ogImage, ogSize } from "@/lib/og";
import { getTool } from "@/lib/tools";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "QR code generator";

export default function Image() {
  const tool = getTool("qr-code-generator", "en");
  return ogImage(tool.heading, [tool.from, tool.to], tool.color);
}
