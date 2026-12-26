import Link from "next/link";
import { ProsePage } from "@/components/prose-page";
import { PATHS } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo";
import { SITE, STORAGE_ABOVE_MB } from "@/lib/site";

export const metadata = pageMetadata("privacy", "vi", "Quyền riêng tư", `${SITE.name} làm gì với file của bạn, và cách thống kê, quảng cáo, cookie hoạt động trên trang này.`, true);

export default function Page() {
  return (
    <ProsePage title="Quyền riêng tư">
      <p>Cập nhật lần cuối ngày 26 tháng 12 năm 2026.</p>
      <h2>File của bạn</h2>
      <p>
        Khi bạn chuyển đổi tài liệu hoặc tách nền ảnh, file được gửi đến máy chủ của chúng tôi qua kết nối mã hoá. File
        được xử lý trong một thư mục tạm, thư mục này bị xoá ngay khi xong việc, dù thành công hay không. Với ảnh, trình
        duyệt chỉ gửi một bản thu nhỏ. Chúng tôi không đọc file, không giữ bản sao, không chia sẻ và không dùng file để
        huấn luyện bất cứ thứ gì.
      </p>
      {STORAGE_ABOVE_MB > 0 && (
        <p>
          Tài liệu trên {STORAGE_ABOVE_MB} MB được đặt trong kho lưu trữ riêng trong lúc chuyển đổi và bị xoá ngay sau đó.
          Nếu bạn rời trang trước khi việc chuyển đổi bắt đầu, file sẽ tự động bị xoá sau khoảng một ngày. Không ai khác
          mở được file.
        </p>
      )}
      <p>
        Chúng tôi ghi lại công cụ nào đã chạy, dung lượng file, thời gian xử lý và có thành công hay không. Chúng tôi
        không ghi lại tên file hay nội dung.
      </p>
      <p>
        Công cụ tạo mã QR chạy trong trình duyệt của bạn. Nội dung bạn nhập và hình bạn thêm không được gửi đến máy chủ. Mã
        văn bản có thể mở một trang trên website này để hiện nội dung của bạn. Nội dung nằm ngay trong đường dẫn, ở phần mà
        trình duyệt không gửi cho máy chủ, và trang đó không có thống kê hay quảng cáo. Ai quét mã cũng đọc được nội dung.
      </p>
      <h2>Địa chỉ IP</h2>
      <p>
        Để một người không làm quá tải dịch vụ, chúng tôi đếm số lượt chuyển đổi gần đây theo địa chỉ IP. Số đếm chỉ nằm
        trong bộ nhớ, không lưu vào ổ đĩa và chỉ dùng cho việc này.
      </p>
      <p>
        Nhà cung cấp hạ tầng vận hành máy chủ cho chúng tôi. Họ thay mặt chúng tôi xử lý yêu cầu của bạn và giữ nhật ký ngắn
        hạn của riêng họ, trong đó có địa chỉ IP, để bảo mật và khắc phục sự cố.
      </p>
      {SITE.gaId && (
        <>
          <h2>Thống kê truy cập</h2>
          <p>
            Chúng tôi dùng Google Analytics để biết mọi người dùng trang và công cụ nào. Dịch vụ này thu thập những thông
            tin như loại thiết bị, vị trí gần đúng và các trang bạn xem, đồng thời dùng cookie để phân biệt các lượt truy
            cập. Google Analytics không bao giờ nhận được file hay tên file của bạn. Bạn có thể từ chối bằng{" "}
            <a href="https://tools.google.com/dlpage/gaoptout">tiện ích trình duyệt của Google</a>.
          </p>
        </>
      )}
      {SITE.adsClient && (
        <>
          <h2>Quảng cáo</h2>
          <p>
            Các nhà cung cấp bên thứ ba, trong đó có Google, dùng cookie để hiển thị quảng cáo dựa trên những lần bạn truy
            cập trang này hoặc trang khác trước đây. Cookie quảng cáo của Google cho phép Google và các đối tác hiển thị
            quảng cáo dựa trên những lượt truy cập đó.
          </p>
          <p>
            Bạn có thể tắt quảng cáo được cá nhân hoá trong{" "}
            <a href="https://myadcenter.google.com/">phần cài đặt quảng cáo của Google</a>, hoặc tắt của nhiều nhà cung cấp
            khác tại <a href="https://www.aboutads.info/">aboutads.info</a>. Google giải thích thêm về{" "}
            <a href="https://policies.google.com/technologies/partner-sites">cách họ dùng thông tin từ các trang sử dụng dịch vụ của Google</a>.
          </p>
          <p>
            Tại Khu vực Kinh tế châu Âu, Vương quốc Anh và Thuỵ Sĩ, bạn sẽ được hỏi trước khi áp dụng. Bạn có thể thay đổi
            sau bằng mục “Lựa chọn về quảng cáo” ở cuối mỗi trang.
          </p>
        </>
      )}
      <h2>Câu hỏi</h2>
      <p>Hãy dùng thông tin trên <Link href={PATHS.contact.vi}>trang liên hệ</Link>.</p>
    </ProsePage>
  );
}
