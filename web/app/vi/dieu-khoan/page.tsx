import Link from "next/link";
import { ProsePage } from "@/components/prose-page";
import { PATHS } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata = pageMetadata("terms", "vi", "Điều khoản sử dụng", `Điều khoản khi dùng các công cụ xử lý file miễn phí trên ${SITE.name}.`, true);

export default function Page() {
  return (
    <ProsePage title="Điều khoản sử dụng">
      <p>Cập nhật lần cuối ngày 26 tháng 12 năm 2026.</p>
      <h2>Sử dụng công cụ</h2>
      <p>
        Các công cụ miễn phí cho cả mục đích cá nhân và thương mại. Bạn chỉ tải lên những file mà mình có quyền sử dụng,
        và không dùng trang web cho việc trái pháp luật, phát tán mã độc, làm quá tải dịch vụ hay tìm cách vượt giới hạn
        của dịch vụ.
      </p>
      <h2>Nội dung của bạn</h2>
      <p>File của bạn và kết quả vẫn thuộc về bạn. Chúng tôi chỉ xử lý để trả về kết quả bạn yêu cầu.</p>
      <h2>Không bảo đảm</h2>
      <p>
        Kết quả chuyển đổi không phải lúc nào cũng hoàn hảo, nên hãy kiểm tra trước khi sử dụng và giữ lại file gốc. Dịch
        vụ được cung cấp nguyên trạng, không kèm bảo đảm, và có thể thay đổi hoặc tạm ngừng. Trong phạm vi pháp luật cho
        phép, chúng tôi không chịu trách nhiệm về thiệt hại phát sinh từ việc sử dụng dịch vụ.
      </p>
      <h2>Câu hỏi</h2>
      <p>Hãy dùng thông tin trên <Link href={PATHS.contact.vi}>trang liên hệ</Link>.</p>
    </ProsePage>
  );
}
