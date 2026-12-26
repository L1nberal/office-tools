import { ProsePage } from "@/components/prose-page";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata = pageMetadata("contact", "vi", "Liên hệ", `Cách liên hệ với ${SITE.name} khi bạn gặp lỗi, có câu hỏi hoặc góp ý.`, true);

export default function Page() {
  return (
    <ProsePage title="Liên hệ">
      {SITE.email ? (
        <p>
          Gửi email đến <a href={`mailto:${SITE.email}`}>{SITE.email}</a> khi bạn có câu hỏi, gặp lỗi hoặc muốn góp ý.
        </p>
      ) : (
        <p>Địa chỉ liên hệ sẽ sớm có ở đây.</p>
      )}
      <p>
        Nếu chuyển đổi bị lỗi, hãy cho biết bạn dùng công cụ nào, thấy thông báo gì và file thuộc loại nào. Xin đừng gửi
        file có thông tin riêng tư.
      </p>
    </ProsePage>
  );
}
