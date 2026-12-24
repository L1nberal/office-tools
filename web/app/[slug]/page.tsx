import type { Metadata } from "next";
import { ConvertTool } from "@/components/convert/convert-tool";
import { ToolPage } from "@/components/tool-page";
import { pageMetadata } from "@/lib/seo";
import { CONVERTERS, getTool } from "@/lib/tools";

export const dynamicParams = false;
export const generateStaticParams = () => CONVERTERS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const tool = getTool((await params).slug);
  return pageMetadata(`/${tool.slug}`, tool.title, tool.description);
}

export default async function Page({ params }: PageProps<"/[slug]">) {
  const tool = getTool((await params).slug);
  return (
    <ToolPage tool={tool}>
      <ConvertTool key={tool.slug} slug={tool.slug} />
    </ToolPage>
  );
}
