import { ogImage, ogSize } from "@/lib/og";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Công cụ miễn phí cho PDF, Word, Markdown, ảnh và mã QR";

export default function Image() {
  return ogImage("Công cụ miễn phí cho tài liệu, ảnh và mã QR", ["PDF", "DOCX", "MD", "PNG", "QR"]);
}
