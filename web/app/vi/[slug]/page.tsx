import type { Metadata } from "next";
import { ConvertTool } from "@/components/convert/convert-tool";
import { ToolPage } from "@/components/tool-page";
import { pageMetadata } from "@/lib/seo";
import { converterAt, convertersIn, segmentOf } from "@/lib/tools";

export const dynamicParams = false;
export const generateStaticParams = () => convertersIn("vi").map((t) => ({ slug: segmentOf(t) }));

export async function generateMetadata({ params }: PageProps<"/vi/[slug]">): Promise<Metadata> {
  const tool = converterAt((await params).slug, "vi");
  return pageMetadata(tool.slug, "vi", tool.title, tool.description);
}

export default async function Page({ params }: PageProps<"/vi/[slug]">) {
  const tool = converterAt((await params).slug, "vi");
  return (
    <ToolPage tool={tool} locale="vi">
      <ConvertTool key={tool.slug} tool={{ slug: tool.slug, to: tool.to, convert: tool.convert }} />
    </ToolPage>
  );
}
