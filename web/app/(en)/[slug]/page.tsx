import type { Metadata } from "next";
import { ConvertTool } from "@/components/convert/convert-tool";
import { ToolPage } from "@/components/tool-page";
import { pageMetadata } from "@/lib/seo";
import { converterAt, convertersIn, segmentOf } from "@/lib/tools";

export const dynamicParams = false;
export const generateStaticParams = () => convertersIn("en").map((t) => ({ slug: segmentOf(t) }));

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const tool = converterAt((await params).slug, "en");
  return pageMetadata(tool.slug, "en", tool.title, tool.description);
}

export default async function Page({ params }: PageProps<"/[slug]">) {
  const tool = converterAt((await params).slug, "en");
  return (
    <ToolPage tool={tool} locale="en">
      <ConvertTool key={tool.slug} tool={{ slug: tool.slug, to: tool.to, convert: tool.convert }} />
    </ToolPage>
  );
}
