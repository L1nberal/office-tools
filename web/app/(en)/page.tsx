import type { Metadata } from "next";
import { Home } from "@/components/pages/home";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

const title = `${SITE.name}: Free PDF, Word, QR and Image Tools`;

export const metadata: Metadata = {
  ...pageMetadata(
    "home",
    "en",
    title,
    "Free online tools to convert PDF, Word and Markdown files, design QR codes and remove image backgrounds. No sign-up and no watermark.",
    true,
  ),
  title: { absolute: title },
};

export default function Page() {
  return <Home locale="en" />;
}
