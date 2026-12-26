import Link from "next/link";
import { ProsePage } from "@/components/prose-page";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { TOOLS } from "@/lib/tools";

export const metadata = pageMetadata("about", "vi", "Giới thiệu", `${SITE.name} làm được gì, các công cụ hoạt động ra sao và dựa trên những dự án mã nguồn mở nào.`, true);

export default function Page() {
  return (
    <ProsePage title={`Giới thiệu ${SITE.name}`}>
      <p>
        {SITE.name} là bộ công cụ nhỏ, miễn phí cho những việc hằng ngày với file. Mỗi công cụ làm đúng một việc, không
        cần tài khoản, và nói rõ khi gặp file mà nó không xử lý được.
      </p>
      <ul>
        {TOOLS.vi.map((t) => (
          <li key={t.slug}><Link href={t.path}>{t.name}</Link>: {t.card}</li>
        ))}
      </ul>
      <h2>Chi phí đến từ đâu?</h2>
      <p>Quảng cáo trả tiền cho máy chủ. Quảng cáo không ảnh hưởng đến cách công cụ hoạt động hay chất lượng kết quả.</p>
      <h2>Dựa trên mã nguồn mở</h2>
      <p>
        Bộ chuyển đổi dùng LibreOffice, pandoc, pdf2docx, PyMuPDF, ONNX Runtime và mô hình IS-Net của dự án DIS. Mã QR
        dùng qr-code-styling và jsQR.
        {SITE.converterSource && (
          <> Mã nguồn của dịch vụ chuyển đổi được <a href={SITE.converterSource}>công bố theo giấy phép AGPL</a>.</>
        )}
      </p>
    </ProsePage>
  );
}
