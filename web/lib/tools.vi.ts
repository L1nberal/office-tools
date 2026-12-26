import type { ToolSlug } from "./routes";
import { MAX_FILE_MB } from "./site";
import type { ToolText } from "./tools";

const DELETED =
  "File được gửi đến máy chủ qua kết nối mã hoá, chuyển đổi rồi xoá ngay khi xong. Chúng tôi không giữ bản sao, không ghi lại tên file hay nội dung.";
const LIMITS =
  `Mỗi file tối đa ${MAX_FILE_MB} MB và bạn được chuyển đổi 20 lần trong mỗi 10 phút. Không cần tài khoản, không chèn watermark.`;

/** Written for how people search in Vietnamese, not translated word for word. */
export const VIETNAMESE: Record<ToolSlug, ToolText> = {
  "pdf-to-word": {
    name: "PDF sang Word",
    title: "Chuyển PDF sang Word miễn phí, sửa được",
    description:
      "Chuyển file PDF sang Word online miễn phí, giữ bảng, hình ảnh và bố cục, không lỗi font tiếng Việt. Không cần đăng ký, không watermark.",
    heading: "Chuyển PDF sang Word",
    lead: "Nhận file DOCX chỉnh sửa được, với chữ, bảng và hình ảnh nằm đúng chỗ.",
    card: "Biến file PDF thành tài liệu Word sửa được.",
    pick: "Chọn file PDF",
    working: "Đang dựng lại tài liệu",
    steps: [
      "Chọn file PDF hoặc kéo thả vào khung bên trên.",
      "Chờ công cụ dựng lại chữ, bảng và hình ảnh thành tài liệu Word. File dài sẽ lâu hơn.",
      "Tải file DOCX về và mở bằng Word, Google Docs, LibreOffice hoặc Pages.",
    ],
    sections: [
      {
        heading: "Loại PDF nào chuyển đẹp nhất?",
        body: [
          "PDF được xuất ra từ một tài liệu sẽ cho kết quả tốt nhất: báo cáo, hợp đồng, công văn, hoá đơn, CV. Đoạn văn vẫn là đoạn văn, bảng có đường kẻ vẫn là bảng thật trong Word, và hình ảnh nằm gần phần chữ của nó.",
          "File PDF không lưu đoạn văn hay bảng, chỉ lưu vị trí của từng chữ trên trang. Vì vậy công cụ nào cũng phải tự đoán lại cấu trúc. Một báo cáo đơn giản có thể gần như giống hệt bản gốc, còn trang tạp chí nhiều cột thì thường phải chỉnh thêm.",
        ],
      },
      {
        heading: "Những chỗ nên kiểm tra lại",
        body: [
          "Hãy xem kỹ các trang nhiều cột, bảng không có đường kẻ, biểu mẫu, chú thích cuối trang và chữ nằm đè lên hình. Nếu máy bạn không có font mà PDF dùng, Word sẽ thay bằng font khác và chữ có thể xuống dòng ở chỗ khác.",
          "PDF scan là ảnh chụp của trang giấy nên không có chữ để chỉnh sửa. Khi gặp file như vậy, công cụ sẽ báo cho bạn biết thay vì trả về một tài liệu trống.",
        ],
      },
    ],
    faq: [
      { q: "File Word nhận được có sửa được không?", a: "Có. Bạn nhận được file DOCX bình thường, có chữ và bảng thật, không phải ảnh chụp từng trang." },
      { q: "Chuyển PDF sang Word có bị lỗi font tiếng Việt không?", a: "Chữ tiếng Việt có dấu được giữ nguyên nếu PDF lưu chữ đúng chuẩn Unicode. Một số PDF cũ dùng font như VNI hoặc TCVN3 (.VnTime) có thể ra sai chữ, vì chính file PDF đã lưu sai mã." },
      { q: "Có chuyển được PDF scan sang Word không?", a: "Chưa. Bản scan cần nhận dạng chữ (OCR). Nếu bạn bôi đen được chữ khi mở PDF thì công cụ này chuyển được." },
      { q: "PDF có mật khẩu thì làm sao?", a: "Mở PDF bằng mật khẩu, lưu một bản không có mật khẩu rồi chuyển đổi bản đó." },
      { q: "PDF dài bao nhiêu trang thì được?", a: `Tối đa 100 trang. ${LIMITS}` },
      { q: "File của tôi có bị lưu lại không?", a: DELETED },
    ],
  },

  "word-to-pdf": {
    name: "Word sang PDF",
    title: "Chuyển Word sang PDF online miễn phí",
    description:
      "Chuyển Word sang PDF online miễn phí. Đổi file DOCX sang PDF, giữ bảng, hình ảnh, liên kết và chữ tiếng Việt. Không cần đăng ký, không watermark.",
    heading: "Chuyển Word sang PDF",
    lead: "Tạo file PDF hiển thị giống nhau trên mọi thiết bị, sẵn sàng để gửi hoặc in.",
    card: "Cố định bố cục tài liệu trước khi gửi đi.",
    pick: "Chọn file DOCX",
    working: "Đang dàn trang",
    steps: [
      "Chọn file .docx hoặc kéo thả vào khung bên trên.",
      "Chờ vài giây để công cụ dàn trang.",
      "Tải file PDF về và xem lướt lại một lần trước khi gửi.",
    ],
    sections: [
      {
        heading: "Vì sao nên gửi PDF thay vì file Word?",
        body: [
          "Mỗi máy tính mở file Word lại dàn trang một lần. Chỉ cần thiếu font hoặc khác phiên bản Word là phần chữ ký có thể nhảy sang trang mới. PDF cố định bố cục, nên ai mở cũng thấy đúng những trang bạn đã kiểm tra.",
          "PDF hợp với CV, hợp đồng, hoá đơn, bài tập, đơn từ và mọi thứ cần in. Bạn vẫn nên giữ lại file DOCX, vì đó là bản để sửa khi cần.",
        ],
      },
      {
        heading: "Font chữ và bố cục",
        body: [
          "Tài liệu dùng các font phổ biến như Times New Roman, Arial, Calibri, Cambria, Aptos, Segoe UI, Tahoma, Verdana và Georgia sẽ xuống dòng và ngắt trang rất sát bản gốc, vì chúng tôi dùng font miễn phí có cùng độ rộng chữ. Nét chữ có thể hơi khác.",
          "Font ít gặp sẽ được thay bằng font tương tự, trừ khi bạn nhúng font vào file. Trong Word trên Windows, vào File, Options, Save rồi chọn “Embed fonts in the file”. Tiếng Việt có dấu được hỗ trợ đầy đủ.",
        ],
      },
    ],
    faq: [
      { q: "Có chuyển được file .doc cũ không?", a: "Hãy mở file .doc bằng Word, Google Docs hoặc LibreOffice, lưu thành .docx rồi chuyển đổi ở đây." },
      { q: "Liên kết trong PDF có bấm được không?", a: "Có. Các đường dẫn web trong tài liệu vẫn bấm được." },
      { q: "Theo dõi thay đổi và nhận xét có hiện trong PDF không?", a: "Bạn nên chấp nhận hoặc từ chối các thay đổi và xoá nhận xét trước khi chuyển, để PDF không có những thứ ngoài ý muốn." },
      { q: "Chuyển Word sang PDF trên điện thoại được không?", a: "Được. Mở trang này bằng trình duyệt trên điện thoại, chọn file DOCX rồi tải PDF về. Không cần cài ứng dụng." },
      { q: "Có giới hạn dung lượng không?", a: LIMITS },
      { q: "File của tôi có bị lưu lại không?", a: DELETED },
    ],
  },

  "markdown-to-word": {
    name: "Markdown sang Word",
    title: "Chuyển Markdown sang Word (MD sang DOCX)",
    description:
      "Chuyển Markdown sang Word online miễn phí. Dán nội dung từ ChatGPT hoặc tải file .md lên để nhận DOCX có tiêu đề, bảng và danh sách đúng chuẩn.",
    heading: "Chuyển Markdown sang Word",
    lead: "Dán Markdown hoặc tải file lên để nhận DOCX có tiêu đề, danh sách và bảng đúng chuẩn Word.",
    card: "Đưa ghi chú hoặc README cho người dùng Word.",
    pick: "Chọn file Markdown",
    working: "Đang tạo tài liệu",
    steps: [
      "Dán nội dung Markdown hoặc chọn file .md.",
      "Bấm Chuyển sang Word.",
      "Tải file DOCX về. Bạn có thể đổi giao diện cả tài liệu bằng Styles trong Word.",
    ],
    sections: [
      {
        heading: "Chuyển nội dung ChatGPT sang Word",
        body: [
          "ChatGPT, Claude và Gemini thường trả lời bằng Markdown. Nếu dán thẳng vào Word, bạn dễ gặp các dấu # và ** còn sót lại. Hãy dán vào đây, các dấu đó sẽ trở thành tiêu đề, chữ đậm và bảng thật.",
          "Công cụ không tải hình từ trên mạng hay từ máy của bạn, nên liên kết hình sẽ được thay bằng phần mô tả. Bạn chèn lại hình trong Word sau.",
        ],
      },
      {
        heading: "Hỗ trợ những gì?",
        body: [
          "Công cụ đọc Markdown kiểu GitHub: tiêu đề, chữ đậm, chữ nghiêng, liên kết, danh sách nhiều cấp, danh sách việc cần làm, bảng, trích dẫn, chú thích và khối mã. Tên bài, tác giả và ngày trong khối YAML ở đầu file sẽ thành phần tiêu đề của tài liệu.",
          "Tiêu đề dùng đúng kiểu Heading của Word. Nhờ vậy bạn tạo được mục lục tự động, và chỉ cần sửa một kiểu là mọi tiêu đề cùng cấp thay đổi theo.",
        ],
      },
    ],
    faq: [
      { q: "Bảng có chuyển được không?", a: "Có. Bảng Markdown thành bảng thật trong Word, có đường kẻ và giữ căn lề của từng cột." },
      { q: "Có dùng được mẫu Word riêng của tôi không?", a: "Ở đây thì chưa, nhưng tài liệu dùng các kiểu chuẩn của Word. Bạn vào thẻ Design để đổi giao diện, hoặc sửa trực tiếp các kiểu Heading." },
      { q: "Khối mã có được giữ nguyên không?", a: "Có. Mã vẫn dùng font có độ rộng đều nhau và giữ nguyên khoảng trắng." },
      { q: "Có giới hạn dung lượng không?", a: LIMITS },
      { q: "Nội dung của tôi có bị lưu lại không?", a: DELETED },
    ],
  },

  "word-to-markdown": {
    name: "Word sang Markdown",
    title: "Chuyển Word sang Markdown (DOCX sang MD)",
    description:
      "Chuyển Word sang Markdown online miễn phí. Đổi file DOCX thành MD gọn gàng kiểu GitHub, giữ tiêu đề, danh sách, bảng, liên kết và hình ảnh.",
    heading: "Chuyển Word sang Markdown",
    lead: "Đổi file DOCX thành Markdown gọn gàng kiểu GitHub để sao chép hoặc tải về.",
    card: "Đưa tài liệu lên wiki, GitHub hoặc blog.",
    pick: "Chọn file DOCX",
    working: "Đang viết Markdown",
    steps: [
      "Chọn file .docx hoặc kéo thả vào khung bên trên.",
      "Xem lại Markdown trong phần xem trước.",
      "Sao chép hoặc tải file .md về. Nếu tài liệu có hình, bạn nhận được file ZIP gồm phần chữ và thư mục hình.",
    ],
    sections: [
      {
        heading: "Làm sao để Markdown gọn gàng?",
        body: [
          "Công cụ dựa vào kiểu (Styles) của Word chứ không dựa vào hình thức của chữ. Dòng dùng kiểu Heading 2 sẽ thành ##, còn dòng chỉ được phóng to và in đậm sẽ thành chữ đậm. Nếu thiếu tiêu đề, hãy gán kiểu Heading trong Word rồi chuyển lại.",
          "Danh sách, liên kết, chữ đậm, chữ nghiêng, chú thích và bảng đơn giản đều được giữ. Markdown không có cách ghi khổ giấy, chia cột, màu sắc hay font chữ, nên những thứ đó bị bỏ qua.",
        ],
      },
      {
        heading: "Bảng và hình ảnh",
        body: [
          "Bảng đơn giản thành bảng Markdown. Bảng có ô gộp hoặc nhiều đoạn văn trong một ô được viết bằng HTML, GitHub và hầu hết công cụ Markdown đều hiển thị đúng.",
          "Hình ảnh được lưu trong một thư mục riêng và liên kết từ phần chữ. Hãy để thư mục đó cạnh file .md thì hình mới hiện.",
        ],
      },
    ],
    faq: [
      { q: "Tôi nhận được loại Markdown nào?", a: "Markdown kiểu GitHub. Dùng được trên GitHub, GitLab, Obsidian, VS Code và hầu hết công cụ viết tài liệu, viết blog." },
      { q: "Vì sao tôi nhận được file ZIP?", a: "Vì tài liệu có hình ảnh, mà Markdown chỉ liên kết đến hình chứ không chứa được hình. File ZIP gồm file .md và các hình đi kèm." },
      { q: "Có dùng cho Google Docs được không?", a: "Được. Trong Google Docs, chọn Tệp, Tải xuống, Microsoft Word (.docx), rồi chuyển đổi file đó ở đây." },
      { q: "Có giới hạn dung lượng không?", a: LIMITS },
      { q: "File của tôi có bị lưu lại không?", a: DELETED },
    ],
  },

  "qr-code-generator": {
    name: "Tạo mã QR",
    title: "Tạo mã QR miễn phí, có logo và màu sắc",
    description:
      "Tạo mã QR online miễn phí, chèn logo, đổi màu và kiểu chấm. Dùng cho link, WiFi, danh bạ, văn bản. Tải PNG hoặc SVG, mã không hết hạn.",
    heading: "Tạo mã QR theo phong cách của bạn",
    lead: "Chọn kiểu, đặt hình của bạn vào giữa và tải về một mã QR không bao giờ hết hạn.",
    card: "Thiết kế mã cho link, WiFi hoặc danh bạ.",
    steps: [
      "Chọn nội dung của mã: liên kết, văn bản, WiFi, email, số điện thoại hoặc danh bạ.",
      "Thêm ảnh hoặc logo vào giữa nếu muốn, rồi chọn kiểu và chỉnh chấm, góc, màu sắc.",
      "Xem mã đã quét thử thành công chưa, rồi tải PNG để dùng trên màn hình hoặc SVG để in.",
    ],
    sections: [
      {
        heading: "Mã QR dùng được mãi",
        body: [
          "Nội dung nằm ngay trong các chấm của mã. Không giới hạn lượt quét và không phải gia hạn. Mã chứa liên kết sẽ dẫn thẳng đến liên kết của bạn, không đi qua trang của chúng tôi, nên còn liên kết là còn dùng được.",
          "Đổi lại, mã đã in ra thì không sửa được. Nếu địa chỉ có thể thay đổi, hãy trỏ mã đến một trang trên website của bạn để sau này chuyển hướng.",
        ],
      },
      {
        heading: "Tạo mã QR WiFi cho quán và nhà ở",
        body: [
          "Chọn WiFi, nhập đúng tên mạng và mật khẩu. Khách chỉ cần quét mã là điện thoại hỏi có muốn kết nối không, không phải gõ mật khẩu. Khi đổi mật khẩu WiFi, bạn cần tạo mã mới.",
        ],
      },
      {
        heading: "Làm sao để mã dễ quét?",
        body: [
          "Màu chấm phải đậm hơn hẳn màu nền, và luôn chừa lề trống quanh mã. Nội dung càng ngắn thì chấm càng to, càng dễ quét từ xa.",
          "Khi in, mã nên rộng ít nhất 2 cm nếu cầm trên tay. Cách tính nhanh là lấy khoảng cách quét chia cho mười: áp phích nhìn từ 2 m cần mã rộng khoảng 20 cm. Hãy in thử và quét bằng hai điện thoại khác nhau.",
        ],
      },
    ],
    faq: [
      { q: "Mã QR có hết hạn không?", a: "Không. Đây là mã tĩnh, nội dung nằm ngay trong mã nên không có gì để hết hạn hay phải trả phí duy trì. Riêng mã văn bản mở thành trang web thì cần trang này còn hoạt động, vì trang đó hiện nội dung cho người quét." },
      { q: "Vì sao quét mã văn bản mà điện thoại không hiện gì?", a: "Camera của nhiều điện thoại chỉ phản ứng với thứ mở được như liên kết, WiFi và danh bạ, còn chữ thường thì bỏ qua. Hãy chọn “Mở thành trang web” để mã trở thành liên kết hiện nội dung của bạn. Mã chỉ có chữ vẫn đọc được bằng ứng dụng quét QR." },
      { q: "Có dùng mã cho kinh doanh được không?", a: "Được. Bạn có thể dùng mã trên bao bì, thực đơn, tờ rơi và mọi mục đích thương mại mà không mất phí." },
      { q: "Có tạo được mã QR chuyển khoản ngân hàng không?", a: "Chưa. Mã chuyển khoản dùng chuẩn VietQR riêng. Hãy lấy mã đó trong ứng dụng ngân hàng của bạn." },
      { q: "Nên tải PNG hay SVG?", a: "Dùng PNG cho website, tài liệu và mạng xã hội. Dùng SVG để in ấn và làm bảng hiệu, vì phóng to bao nhiêu cũng sắc nét." },
      { q: "Chèn logo vào giữa có làm mã khó quét không?", a: "Thường là không. Khi có hình, công cụ tự bật mức sửa lỗi cao nhất để máy quét khôi phục phần bị che. Bước quét thử sẽ cảnh báo nếu có vấn đề." },
      { q: "Các bạn có thấy nội dung mã của tôi không?", a: "Không. Mã được tạo ngay trong trình duyệt, nên văn bản, mật khẩu WiFi và hình của bạn không gửi đến máy chủ. Với mã mở thành trang web, nội dung nằm ở phần đường dẫn mà trình duyệt giữ lại, nên máy chủ cũng không nhận được." },
    ],
  },

  "remove-background": {
    name: "Tách nền ảnh",
    title: "Tách nền ảnh, xoá phông online miễn phí",
    description:
      "Tách nền ảnh, xoá phông tự động online miễn phí. Tải ảnh JPG, PNG, WebP lên, nhận PNG nền trong suốt hoặc nền trắng. Không đăng ký, không watermark.",
    heading: "Tách nền ảnh tự động",
    lead: "Tải ảnh lên, chọn thứ muốn giữ, rồi nhận ảnh PNG nền trong suốt hoặc nền màu bạn thích.",
    card: "Tách người hoặc sản phẩm ra khỏi nền.",
    pick: "Chọn ảnh",
    working: "Đang quét ảnh, thường mất 10 đến 20 giây",
    steps: [
      "Chọn ảnh JPG, PNG hoặc WebP, hoặc kéo thả vào khung bên trên.",
      "Chờ tối đa nửa phút để công cụ quét ảnh. Nếu ảnh có nhiều vật thể riêng biệt, hãy chạm vào thứ bạn không muốn giữ.",
      "Để nền trong suốt hoặc chọn màu nền, rồi tải ảnh PNG về.",
    ],
    sections: [
      {
        heading: "Ảnh nào xoá phông đẹp nhất?",
        body: [
          "Viền sẽ sạch nhất khi chủ thể rõ nét, nằm trọn trong khung hình và khác màu hoặc khác độ sáng với phần phía sau. Ảnh người, thú cưng, sản phẩm, xe cộ và đồ nội thất đều phù hợp.",
          "Tóc bay, lông thú, thuỷ tinh, khói và bóng đậm thì khó hơn. Nếu viền bị lem, hãy thử ảnh sáng hơn hoặc có nền đơn giản hơn.",
        ],
      },
      {
        heading: "Nền trong suốt hay nền trắng?",
        body: [
          "Chọn nền trong suốt khi bạn định ghép ảnh vào slide, thiết kế hoặc trang web. Chọn nền trắng cho ảnh sản phẩm đăng lên sàn thương mại điện tử và ảnh kiểu ảnh thẻ, vì nhiều nơi yêu cầu nền trắng.",
          "File tải về luôn là PNG, vì JPG không lưu được phần trong suốt. Nếu sau đó bạn lưu lại thành JPG, phần trong suốt thường biến thành màu trắng hoặc đen.",
        ],
      },
    ],
    faq: [
      { q: "Tách nền có làm giảm chất lượng ảnh không?", a: "Không. Ảnh giữ nguyên kích thước đến 25 megapixel. Ảnh lớn hơn sẽ được thu nhỏ về mức đó." },
      { q: "Ảnh có nhiều vật thể, tôi chỉ giữ một được không?", a: "Được, nếu chúng không chạm nhau. Mỗi vật thể riêng biệt có một nút để bạn chọn giữ hay xoá. Người hoặc đồ vật chạm nhau, che nhau thì được tính là một." },
      { q: "Có đổi được màu nền ảnh không?", a: "Có. Sau khi tách nền, chọn Trắng hoặc Màu khác để đặt nền một màu. Muốn ghép vào ảnh khác, hãy tải bản trong suốt rồi ghép bằng ứng dụng thiết kế." },
      { q: "Có dùng được ảnh HEIC của iPhone không?", a: "Chưa dùng trực tiếp được. Hãy lưu ảnh thành JPG trước. Trên iPhone, vào Cài đặt, Camera, Định dạng, chọn Tương thích nhất để ảnh chụp mới là JPG." },
      { q: "Có tách nền logo được không?", a: "Bạn có thể thử, nhưng công cụ được làm cho ảnh chụp nên có thể mất nét mảnh hoặc chữ rời. Với logo, dùng file vector gốc sẽ đẹp hơn." },
      { q: "Có giới hạn dung lượng không?", a: "Mỗi ảnh tối đa 50 MB và bạn được dùng 20 lần trong mỗi 10 phút. Không cần tài khoản, không chèn watermark." },
      { q: "Ảnh của tôi có bị lưu lại không?", a: "Không. Trình duyệt gửi một bản thu nhỏ, cạnh dài nhất 1600 pixel, đến máy chủ qua kết nối mã hoá. Máy chủ tìm chủ thể rồi xoá bản đó ngay khi xong." },
    ],
  },
};
