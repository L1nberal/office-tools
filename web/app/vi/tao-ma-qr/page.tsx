import { QrTool } from "@/components/qr/qr-tool";
import { ToolPage } from "@/components/tool-page";
import { pageMetadata } from "@/lib/seo";
import { getTool } from "@/lib/tools";

const tool = getTool("qr-code-generator", "vi");

export const metadata = pageMetadata(tool.slug, "vi", tool.title, tool.description);

export default function Page() {
  return (
    <ToolPage tool={tool} locale="vi">
      <QrTool />
    </ToolPage>
  );
}
