import { ogImage, ogSize } from "@/lib/og";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Free tools for PDF, Word, Markdown, images and QR codes";

export default function Image() {
  return ogImage("Free tools for documents, images and QR codes", ["PDF", "DOCX", "MD", "PNG", "QR"]);
}
