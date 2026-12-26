import type { Metadata } from "next";
import { TextMessage } from "@/components/qr/text-message";

export const metadata: Metadata = {
  title: "Tin nhắn từ mã QR",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return <TextMessage />;
}
