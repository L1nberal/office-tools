import { ogImage, ogSize } from "@/lib/og";
import { converterAt, convertersIn, segmentOf } from "@/lib/tools";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Free online file converter";

export const generateStaticParams = () => convertersIn("en").map((t) => ({ slug: segmentOf(t) }));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const tool = converterAt((await params).slug, "en");
  return ogImage(tool.heading, [tool.from, tool.to], tool.color);
}
