import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/prose-page";
import { SiteShell } from "@/components/site-shell";
import { vietnameseFonts } from "@/lib/fonts/vi";
import { siteMetadata, siteViewport } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = { ...siteMetadata, title: "Page not found" };
export const viewport = siteViewport;

/** One page serves both languages, because an unknown address belongs to neither. */
export default function NotFound() {
  return (
    <SiteShell locale="en" fonts={vietnameseFonts}>
      <ProsePage title="Page not found">
        <p>This address doesn&apos;t lead anywhere. <Link href="/">See all the tools</Link> instead.</p>
        <p lang="vi">Không tìm thấy trang này. <Link href="/vi">Xem tất cả công cụ bằng tiếng Việt</Link>.</p>
      </ProsePage>
    </SiteShell>
  );
}
