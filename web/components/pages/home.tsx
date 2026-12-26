import Link from "next/link";
import { type Locale, PATHS, type ToolSlug } from "@/lib/routes";
import { TEXT } from "@/lib/text";
import { convertersIn, TOOLS } from "@/lib/tools";
import { FileSheet } from "../file-sheet";
import { HomeDrop } from "../home-drop";

/** Where each folder's tab sits, so none hides behind another. */
const TAB_AT = ["4%", "24%", "44%", "8%", "30%", "52%"];

const COPY: Record<Locale, {
  heading: string;
  lead: string;
  tab: (from: string, to: string) => string;
  tabs: Partial<Record<ToolSlug, string>>;
  filesHeading: string;
  files: string;
  privacyLink: string;
}> = {
  en: {
    heading: "Drop a file. Choose what it becomes.",
    lead: "Convert PDF, Word and Markdown, design QR codes, and cut out photo backgrounds. It's free, with no account and no watermark.",
    tab: (from, to) => `${from} to ${to}`,
    tabs: { "remove-background": "Photo to cutout", "qr-code-generator": "Anything to QR" },
    filesHeading: "What happens to your files",
    files: "Conversions run on our server. Your file travels over an encrypted connection, is processed, and is deleted as soon as the conversion ends. For photos, only a smaller copy is sent. QR codes are made entirely in your browser.",
    privacyLink: "Read the privacy page",
  },
  vi: {
    heading: "Thả file vào. Chọn định dạng bạn cần.",
    lead: "Chuyển PDF sang Word, Word sang PDF, đổi Markdown, tạo mã QR và tách nền ảnh. Miễn phí, không cần tài khoản, không chèn watermark.",
    tab: (from, to) => `${from} sang ${to}`,
    tabs: { "remove-background": "Ảnh đã tách nền", "qr-code-generator": "Mã QR" },
    filesHeading: "File của bạn được xử lý thế nào?",
    files: "Việc chuyển đổi chạy trên máy chủ của chúng tôi. File được gửi qua kết nối mã hoá, xử lý rồi xoá ngay khi xong. Với ảnh, chỉ một bản thu nhỏ được gửi đi. Mã QR được tạo hoàn toàn trong trình duyệt của bạn.",
    privacyLink: "Đọc trang quyền riêng tư",
  },
};

export function Home({ locale }: { locale: Locale }) {
  const copy = COPY[locale];
  return (
    <>
      <div className="bg-brand text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-12 pb-20 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-20 lg:pb-32">
          <div>
            <h1 className="sign text-[clamp(2.25rem,5.2vw,4rem)]">{copy.heading}</h1>
            <p className="mt-6 max-w-lg text-xl">
              {copy.lead}
            </p>
          </div>
          <div className="relative text-ink lg:rotate-2">
            <HomeDrop
              tools={convertersIn(locale).map(({ slug, path, name, color, from, to, convert }) => ({
                slug, path, name, color, from, to, extensions: convert.extensions,
              }))}
            />
            <PaperClip />
          </div>
        </div>
      </div>
      <h2 className="sr-only">{TEXT[locale].allTools}</h2>
      <ul>
        {TOOLS[locale].map((t, i) => (
          <li key={t.slug}>
            <Link href={t.path} className="folder" style={{ "--tool": t.color, "--at": TAB_AT[i] } as React.CSSProperties}>
              <span className="folder-tab" aria-hidden="true">{copy.tabs[t.slug] ?? copy.tab(t.from, t.to)}</span>
              <div className="folder-body">
                <div className="mx-auto max-w-6xl px-4 pt-7 pb-14 sm:px-6">
                  <h3 className="sign text-[clamp(1.6rem,3.6vw,2.75rem)]">{t.name}</h3>
                  <p className="mt-2 max-w-md text-lg">{t.card}</p>
                </div>
                <div className="folder-papers">
                  <FileSheet format={t.from} className="w-20 sm:w-36" />
                  <FileSheet format={t.to} className="w-20 sm:w-36" />
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <section className="relative -mt-7 rounded-t-3xl bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:gap-16 lg:py-24">
          <h2 className="sign text-3xl sm:text-4xl">{copy.filesHeading}</h2>
          <p className="text-lg">
            {copy.files}{" "}
            <Link href={PATHS.privacy[locale]} className="font-semibold text-brand underline">{copy.privacyLink}</Link>.
          </p>
        </div>
      </section>
    </>
  );
}

function PaperClip() {
  return (
    <svg viewBox="0 0 40 96" className="absolute -top-8 left-8 w-9" aria-hidden="true">
      <path d="M12 30v42a8 8 0 0 0 16 0V20a12 12 0 0 0-24 0v52" fill="none" stroke="#ffc933" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
