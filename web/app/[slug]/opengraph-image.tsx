import { ogImage, ogSize } from "@/lib/og";
import { CONVERTERS, getTool } from "@/lib/tools";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Free online file converter";

export const generateStaticParams = () => CONVERTERS.map(({ slug }) => ({ slug }));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const tool = getTool((await params).slug);
  return ogImage(tool.heading, [tool.from, tool.to], tool.color);
}
