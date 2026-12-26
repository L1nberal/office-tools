import type { Metadata } from "next";
import { Home } from "@/components/pages/home";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

const title = `${SITE.name}: Chuyển PDF, Word, tạo mã QR, tách nền`;

export const metadata: Metadata = {
  ...pageMetadata(
    "home",
    "vi",
    title,
    "Công cụ online miễn phí: chuyển PDF sang Word, Word sang PDF, đổi Markdown, tạo mã QR có logo và tách nền ảnh. Không cần đăng ký, không watermark.",
  ),
  title: { absolute: title },
};

export default function Page() {
  return <Home locale="vi" />;
}
