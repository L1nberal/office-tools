import type { Metadata } from "next";
import { TextMessage } from "@/components/qr/text-message";

export const metadata: Metadata = {
  title: "Message from a QR code",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return <TextMessage />;
}
