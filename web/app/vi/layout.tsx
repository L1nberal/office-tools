import { SiteShell } from "@/components/site-shell";
import { vietnameseFonts } from "@/lib/fonts/vi";
import { siteMetadata, siteViewport } from "@/lib/seo";
import "../globals.css";

export const metadata = siteMetadata;
export const viewport = siteViewport;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteShell locale="vi" fonts={vietnameseFonts}>{children}</SiteShell>;
}
