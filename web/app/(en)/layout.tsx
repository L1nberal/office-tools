import { SiteShell } from "@/components/site-shell";
import { englishFonts } from "@/lib/fonts/en";
import { siteMetadata, siteViewport } from "@/lib/seo";
import "../globals.css";

export const metadata = siteMetadata;
export const viewport = siteViewport;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteShell locale="en" fonts={englishFonts}>{children}</SiteShell>;
}
