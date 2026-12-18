---
title: "ADR 0007: Chế độ demo: Gemini bậc miễn phí cho phiếu mẫu, giọng đọc chỉ bằng trình duyệt"
template: decision-record
status: accepted
created: 2026-12-11
updated: 2026-12-11
---

# ADR 0007: Chế độ demo: Gemini bậc miễn phí cho phiếu mẫu, giọng đọc chỉ bằng trình duyệt

## Status
accepted (Travis, 11/12/2026, sau 2 vòng `codex-review:plan` và `deepseek-review --deep`). Travis quyết: không trả tiền Gemini, không dùng Cloud TTS (không đăng ký được free trial, nên bỏ cả Cloud TTS lẫn Vertex AI); nút chụp tắt trên prod. Hạn mức thật đã có (RPM 5, RPD 20, TPM 250K) nên bản này thêm kết quả ghi sẵn làm mặc định và tách dự án theo môi trường.

- **Thay một phần ADR 0002:** điều kiện "bậc trả phí" và phần chi phí. Mô hình đọc ảnh đổi sang `gemini-3.5-flash-lite` ngày 18/12 (ADR 0002).
- **Thay toàn phần ADR 0003:** không còn Google Cloud TTS; giọng đọc chỉ là giọng của trình duyệt.
- Sửa luật 3 của AI-RULES §9 và INV-10.

## Context
- Điều khoản Gemini API (tra 11/12/2026, https://ai.google.dev/gemini-api/terms): ở bậc miễn phí ("Unpaid Services"), Google dùng nội dung gửi lên và câu trả lời để cải thiện và phát triển sản phẩm, và người duyệt của Google có thể đọc. Gemini API chỉ là "Paid Service" khi gọi qua một dự án Cloud có tài khoản thanh toán đang hoạt động. Trang giá ghi `gemini-3.8-flash` có bậc miễn phí, cột "Used to improve our products": Yes.
- Hạn mức bậc miễn phí tính theo **dự án**, đọc trong AI Studio; tài liệu không in số cố định cho từng mô hình. **Số thật (Travis đọc ở AI Studio): `gemini-3.8-flash` ngày 11/12/2026 là RPM 5, RPD 20, TPM 250.000 mỗi dự án (quá thấp để giám khảo dùng trực tiếp và chật cho bộ đo). Cập nhật 18/12/2026: reader chuyển sang `gemini-3.5-flash-lite`, bậc miễn phí RPM 15, RPD 500, TPM 250.000 mỗi dự án (dự án `local`), xem ADR 0002.**
- Travis không đăng ký được free trial Google Cloud (11/12/2026). Hệ quả: không có tài khoản thanh toán để trả Cloud TTS hay Vertex AI. Theo tra cứu cùng ngày, 300 USD trial vốn cũng không trả cho Gemini Developer API.
- Luật 1 và INV-11: chỉ phiếu mẫu tự tạo trong `fixtures/` được dùng cho test và demo. Gửi phiếu mẫu tới bậc miễn phí không làm lộ dữ liệu của ai.
- Rủi ro chỉ phát sinh khi **người lạ gửi phiếu thật** vào bản công khai chạy bằng khoá miễn phí: họ không thể đồng ý có hiểu biết việc Google dùng và người duyệt đọc ảnh phiếu của họ.
- Hạn mức miễn phí nhỏ so với bộ đo cũ (20–30 phiếu, nhiều trang, mỗi PR đổi prompt chạy lại; ADR 0001, E05-REQ-06).
- Giọng trình duyệt (Web Speech API): khác nhau theo máy; không có trường giới tính; `pitch` là hệ số từ 0 đến 2 chứ không tính theo nốt, và Safari iOS với Chrome Android xử lý khác nhau (ADR 0003, tra 10/12). Chỉ giọng có `localService === true` chạy trên máy; giọng từ xa gửi văn bản tới máy chủ của hãng trình duyệt.

## Decision drivers
1. Không phát sinh tiền.
2. Không để dữ liệu phiếu thật của người dùng đi vào bậc miễn phí.
3. Demo vẫn chạy đủ luồng cho giám khảo mà không cần phiếu của họ.
4. Bộ đo vẫn đúng luật 6 (chạy lại khi đổi prompt hoặc phần đọc ảnh) trong hạn mức free.
5. Ít bên nhận dữ liệu sức khoẻ nhất có thể.

## Options considered
| Lựa chọn | Ưu | Nhược |
|---|---|---|
| A. Giữ ADR 0002 và 0003: Gemini trả phí, Cloud TTS | Không huấn luyện; hạn mức cao | Tốn tiền; cần tài khoản thanh toán, Travis không có |
| **B. Gemini bậc miễn phí, prod chỉ phiếu mẫu, nút chụp tắt trên prod; giọng trình duyệt** | 0 USD; không có đường nào cho phiếu thật tới bậc miễn phí trên prod; không thêm bên nhận dữ liệu | Giám khảo không thử phiếu riêng; hạn mức nhỏ; giọng tuỳ máy |
| C. Như B nhưng nút chụp bật trên prod, kèm cảnh báo và đồng ý | Giám khảo thử được phiếu riêng | Phiếu thật có thể tới bậc miễn phí; đồng ý của người lạ khó có hiểu biết; mở cửa lạm dụng hạn mức |
| D. Gemini qua Vertex AI (Cloud TTS cũng cần thanh toán) | Không huấn luyện | Cần tài khoản thanh toán; không đăng ký được trial. Để dành (xem "Hướng phát triển") |

## Decision
Chúng ta sẽ chọn **B**.

**1. Gemini bậc miễn phí.** Khoá Gemini nằm ở dự án Google Cloud **không gắn tài khoản thanh toán**. **Ba dự án Gemini, mỗi môi trường một khoá và một hạn mức riêng** (thay hai dự án của ADR 0001; Travis gộp `eval` vào `local` ngày 11/12/2026): `prod` (app công khai), `ci` (lô nhanh trên PR), `local` (máy Travis: thử, chụp phiếu giả và chạy bộ đủ `eval:batch` bằng tay). Nhờ đó việc đo hay CI không làm cạn hạn mức của prod. Vì `local` dùng chung cho thử và bộ đủ, trong ngày chạy `eval:batch` thì không dùng `local` cho việc khác, kẻo hết RPD giữa lô. Hạn mức miễn phí là trần cứng; hết thì Google trả lỗi, không phát sinh tiền. Không gắn tài khoản thanh toán vào bất kỳ dự án nào.

**2. Chế độ demo (mặc định trên prod).**
- **Mặc định là kết quả đọc ghi sẵn.** Mỗi phiếu mẫu có sẵn kết quả đọc thật đã chạy trước bằng dự án `local` (`<id>.read.json`, kèm kết quả viết lại Kết luận chữ nếu có), lưu cùng bản dựng. Chọn phiếu mẫu thì máy chủ trả kết quả ghi sẵn, **không gọi Gemini**, và màn hình ghi rõ "Kết quả ghi sẵn, chạy bằng <mô hình> ngày <ngày ghi>". Luồng sau đó (dò lại, Bộ kiểm an toàn, giải thích, nghe) chạy thật. Kết quả ghi sẵn lấy từ lần đọc ảnh thật, không phải đáp án chuẩn `answer.json`; không bao giờ dùng đáp án chuẩn làm kết quả đọc (E05-REQ-08).
- **Nút "Đọc lại trực tiếp bằng AI"** cạnh kết quả ghi sẵn, kèm "còn N lượt hôm nay". Bấm thì `read` (và bước viết lại nếu có) gọi Gemini thật trên ảnh mẫu. Ngân sách lượt trực tiếp của `prod` là **400 lời gọi mỗi ngày** (chừa 100 trong RPD 500 làm lề cho thử lại và lệch bộ đếm; cập nhật 18/12, trước đó 16 trong RPD 20); đặt lại lúc nửa đêm giờ Pacific như Google. Bộ đếm **đếm theo lời gọi Google, không theo lần bấm**: một lần bấm tốn 1 lời gọi (`read`) hoặc 2 (kèm viết lại Kết luận chữ), và nút tắt khi còn ít hơn số lời gọi lần bấm cần. "Còn N lượt" hiển thị số lần bấm còn đủ ngân sách. **Preview không có lượt trực tiếp** (nút luôn tắt, chỉ kết quả ghi sẵn), nên không ăn vào hạn mức của `ci`; khoá `ci` chỉ dùng cho lô CI. Bộ đếm chỉ là một số nguyên theo ngày, không chứa nội dung nào (luật 2); giữ trong bộ nhớ instance nên **N chỉ là ước tính**, nguồn sự thật là 429 của Google. Hết lượt, hoặc Google trả 429, thì nút tắt và Giao diện quay về kết quả ghi sẵn (mục 3). Giới hạn IP (AD-10) giữ nguyên để một người không dùng hết lượt.
- Màn đầu cho chọn một phiếu mẫu có sẵn (từ `fixtures/`, mang nhãn "PHIẾU MẪU — DỮ LIỆU GIẢ"). Chạy đủ luồng thật: đọc ảnh, dò lại, an toàn, giải thích, nghe.
- Biến môi trường `ENABLE_CAPTURE`: chỉ giá trị đúng chuỗi `1` mới bật; thiếu, rỗng hay giá trị lạ đều là `0`. Máy chủ chỉ chấp nhận cờ khi chạy **local** (`VERCEL_ENV` không đặt, tức `next dev` hoặc chạy trên máy Travis); mọi deployment Vercel (production, preview, giá trị lạ) **ép tắt** dù cấu hình thế nào. Một hàm quyết định duy nhất dùng chung cho `read` và nhánh viết lại của `explain`. Khi `0`: Giao diện không hiện nút chụp, chọn hay tải ảnh; route `read` chỉ nhận JSON đúng schema `{ lang, sampleId }` (`lang` thuộc enum 5 ngôn ngữ, `sampleId` thuộc danh sách cố định), **từ chối mọi trường thừa** kể cả khi `sampleId` hợp lệ, **tự nạp ảnh mẫu từ manifest ở máy chủ**, và từ chối thân có ảnh bằng `403 CAPTURE_DISABLED`; thân quá lớn `413` (giới hạn đếm khi đọc thân, không tin `Content-Length`), sai kiểu nội dung, mã mẫu lạ hay trường thừa `400`. Chặn ở máy chủ vì ẩn nút ở trình duyệt không ngăn được POST trực tiếp. `sampleId` được tra trong danh sách cố định các mã phiếu mẫu, không bao giờ ghép vào đường dẫn tệp.
- **`explain` cùng cổng:** Kết luận chữ là chuỗi tự do của client và nhánh viết lại gọi Gemini bậc miễn phí. Khi `ENABLE_CAPTURE=0`, máy chủ chỉ gọi Gemini viết lại nếu Kết luận chữ **trùng nguyên văn** Kết luận chữ trong đáp án của một phiếu mẫu, và khi gọi thì **dùng chính chuỗi chuẩn lấy từ đáp án ở máy chủ** (không dùng chuỗi client) cùng prompt cố định; khác thì dùng `fallback` mà không gọi Gemini. Bộ kiểm an toàn vẫn chạy trên toàn bộ Phiên đã dò trước mọi nhánh, kể cả khi từ khoá nguy hiểm chỉ ở trang cuối. Đo tỷ lệ nhánh viết lại thật sự chạy trên luồng demo (so khớp tuyệt đối có thể khiến demo hay rơi vào `fallback`). `explain` không gọi mô hình cho việc nào khác (ADR 0006).
- Khi `ENABLE_CAPTURE=1` (**chỉ máy local của Travis, chỉ phiếu giả**; preview giữ chế độ mẫu vì chưa bảo đảm được nguồn dữ liệu ở điểm gửi Gemini, và điều khoản Gemini yêu cầu không gửi thông tin nhạy cảm hay cá nhân lên dịch vụ miễn phí, ô đồng ý không thay được điều đó): trước nút chụp hiện màn cảnh báo bắt buộc "Bản demo này dùng bậc miễn phí của Google Gemini. Google có thể dùng ảnh và nội dung bạn gửi để cải thiện sản phẩm, và người duyệt của Google có thể đọc chúng. Đừng gửi phiếu có thông tin cá nhân của bạn hoặc của người khác." cùng một ô đồng ý riêng, tách khỏi ô 18 tuổi (E01-REQ-24). Chưa đánh dấu cả hai ô thì không gửi được ảnh.

**3. Hết hạn mức.** Khi Google trả `429`/`RESOURCE_EXHAUSTED` hoặc lỗi hạn mức tương đương: `read` trả `429 QUOTA_EXHAUSTED` (khác `RATE_LIMITED` là giới hạn theo IP); `explain` vẫn trả `200` với kết quả an toàn, đoạn soạn sẵn và `conclusion.rest.kind=fallback`, kèm cờ `quotaExhausted` để Giao diện báo nguyên nhân. Giao diện tôn trọng `Retry-After` nếu có và không tự gọi lại. Đường kết quả ghi sẵn tra theo `sampleId` ngay ở máy chủ/bundle, **không gọi Gemini nên vẫn chạy khi `DISABLE_API=1`**; với phiếu nhiều trang, **cả Phiên chuyển sang kết quả ghi sẵn** (không trộn trang đọc trực tiếp với trang ghi sẵn), nhãn xuyên suốt, Bộ kiểm an toàn và Bộ lọc đầu ra vẫn chạy. Giới hạn IP trong bộ nhớ từng instance (AD-10) chỉ giảm tải cục bộ, không bảo vệ hạn mức dùng chung; chấp nhận cho hackathon, công tắc `DISABLE_API` và kết quả ghi sẵn là phương án dự phòng. Giao diện nói rõ đây là giới hạn của bản demo miễn phí, không phải lỗi của người dùng, không tự thử lại liên tục, và đề nghị xem **kết quả ghi sẵn** của phiếu mẫu: bảng lấy từ `<id>.answer.json`, gắn nhãn "kết quả ghi sẵn, không phải lần đọc mới". Mức an toàn vẫn do Bộ kiểm an toàn tính trên bảng đó (INV-4). Kết quả ghi sẵn chỉ dùng cho phiếu mẫu.

**4. Giọng đọc chỉ bằng trình duyệt (thay ADR 0003).**
- Không có route `tts`, không có khoá hay dịch vụ giọng nào ở máy chủ. Giao diện đọc văn bản **đang hiện trên màn** (đã qua Bộ lọc đầu ra) bằng Web Speech API, chỉ khi người dùng bấm nghe (E04-REQ-08). Thông điệp nguy hiểm đọc từ bảng ngôn ngữ.
- Chọn giọng theo ngôn ngữ đã chọn (vi-VN, en-US hoặc en-GB, zh-CN, es-ES, ja-JP), **chỉ giọng `localService === true`** để văn bản không rời máy. Web Speech không có trường giới tính: ưu tiên giọng có tên nằm trong danh sách giọng nữ đã biết của từng ngôn ngữ (`data/voices.json`, lập sau buổi thử), không có thì dùng giọng cục bộ đầu tiên đúng ngôn ngữ và ghi vào "giới hạn đã biết" rằng giới tính không bảo đảm.
- Đặt rõ `utterance.voice` là giọng đã chọn; danh sách giọng nạp muộn (`voiceschanged`) phải được xử lý. Hạ cao độ xấp xỉ một nốt: `pitch = 2 ** (-1 / 12) ≈ 0,94` (trong JavaScript `^` là XOR). Đây chỉ là xấp xỉ vì engine diễn giải `pitch` khác nhau; có engine bỏ qua. Giá trị cuối chốt sau buổi thử (OQ-E04-1).
- Máy không có giọng cục bộ cho ngôn ngữ đó: ẩn nút nghe và nói lý do (E04-REQ-11).
- **Buổi thử 11–12/12 đổi thành:** thử giọng trình duyệt trên một iPhone và một Android, mỗi ngôn ngữ đã làm; ghi bảng (ngôn ngữ, tên giọng, `localService`, nữ hay không nghe được, hạ `pitch` có tác dụng không).

**5. Bộ đo chạy theo lô.** Bộ test chỉ dùng phiếu mẫu, nên gửi tới bậc miễn phí là chấp nhận được (INV-11).
- `eval:batch` chạy tối đa `N` phiếu mỗi lần (N tính từ RPM, RPD, TPM thật ở AI Studio, tính theo số lời gọi mỗi trang, bước viết lại và ngân sách thử lại; ghi vào mục Confirmation; phải chứng minh bộ đủ hoàn tất trong 3 ngày (trừ phần hạn mức preview và CI chạy đồng thời, cộng lượt chấm dùng mô hình nếu có; tính khả thi là điều kiện mở cho tới khi có số thật), nếu không thì giảm bộ nhưng giữ các tiêu chí độ phủ bắt buộc, chốt lại tiêu chí đạt trước khi chạy; RPD đặt lại lúc nửa đêm giờ Pacific), ghi từng kết quả ra tệp tiến độ (chỉ mã phiếu và số liệu, không ảnh, không nội dung đọc), chạy tiếp lần sau từ phiếu chưa xong, thử lại có giới hạn với backoff và jitter khi là giới hạn ngắn hạn, dừng sạch và lưu tiến độ khi hết RPD hoặc gặp 429 không phân loại được.
- Báo cáo độ chính xác chỉ sinh khi mọi phiếu của bộ đã có kết quả **từ cùng một phiên bản** mô hình, prompt, Kho nguồn và Bộ phiếu mẫu; đổi phiên bản thì tiến độ cũ bị bỏ. Báo cáo ghi số lô, ngày chạy từng lô; không chọn lô đẹp (E05-REQ-08, 14).
- CI chạy **lô nhanh cố định 3 phiếu** (UJ-1, một ảnh xấu, một phiếu có Kết luận chữ) trên dự án `ci`, **chỉ khi PR chạm prompt, mô hình hay cấu hình mô hình, hoặc parser/pipeline đọc**; PR khác không gọi Gemini. Ba phiếu khoảng 4 lời gọi; với RPD 500 của `ci` lô nhanh có thể tăng (đề xuất 10 phiếu, khoảng 13 lời gọi, chốt khi làm E05-S3 #14); hết hạn mức thì trạng thái là "đang chờ đánh giá". Bộ đủ chạy tay trên dự án `local` theo lô trước khi merge PR đổi prompt hoặc phần đọc ảnh, và ghi kết quả vào PR (luật 6); số liệu trên trang độ chính xác luôn lấy từ bộ đủ.
- Tiến độ và báo cáo gắn với một **dấu vân tay phiên bản** (prompt, cấu hình, tên mô hình trả về, pipeline đọc, parser, Bộ kiểm an toàn, Bộ lọc, Kho nguồn, fixtures, đáp án, mã chấm); đổi một thành phần thì bỏ tiến độ cũ, đổi mô hình trả về giữa các lô thì dừng gộp. Ghi checkpoint nguyên tử theo từng phiếu, không để hai tiến trình ghi cùng lượt; phiếu lỗi hạ tầng không có kết quả thì chạy lại. **Kết quả ghi sẵn không bao giờ được tính là kết quả đọc ảnh.** Báo cáo nêu số phiếu dự kiến, số hoàn tất, mẫu số từng chỉ số, tiêu chí đạt.
- **Lịch prompt (Travis chốt 11/12/2026).** Đóng băng prompt ngày **22/12** (dời từ 20/12 khi hạn mức tăng lên RPD 500; sau mốc này một thay đổi prompt kéo theo chạy lại cả bộ, luật 6, nên không còn chỗ trống). Chạy bộ đủ và ghi sẵn kết quả đọc (mặc định trên prod) vào **22–23/12/2026** trên dự án Gemini `local`, bộ đủ chạy trong **một lần** (khoảng 26 lời gọi cho 20 phiếu, vài phút với RPM 15); từ 23/12 chỉ ghép báo cáo, quay demo và nộp (hạn Devpost 26/12 05:00 GMT+7). Mốc này nằm ở milestone E04+E05 của GitHub (đã dời đến 22/12).
- **Luật 6 thành điều kiện merge:** PR đổi prompt, mô hình hoặc cấu hình mô hình, pipeline đọc, parser, Kho nguồn hay Bộ phiếu mẫu phải đính kèm báo cáo bộ đủ đạt, gắn với dấu vân tay của bản sắp merge; đổi tiếp thứ ảnh hưởng thì báo cáo hết hiệu lực; hết hạn mức thì trạng thái là "đang chờ đánh giá". PR từ fork: Travis rà mã rồi chạy job có khoá trên chính mã đó; báo cáo phải khớp dấu vân tay của bản sắp merge. Kiểm thử không cần khoá (an toàn, bộ lọc) vẫn chạy mọi PR.
- Chi phí báo cáo vẫn **quy đổi theo giá niêm yết bậc trả phí** (ADR 0002) để OKR-5 không đẹp lên chỉ vì chạy free.

**6. INV-10 sửa lại.** Mọi deployment (prod, preview, CI) chỉ gửi **phiếu mẫu** tới Gemini bậc miễn phí, cả đọc ảnh lẫn viết lại Kết luận chữ. Ảnh phiếu ngoài bộ mẫu chỉ được gửi khi chạy local với `ENABLE_CAPTURE=1` và đã đồng ý riêng (mục 2), và chỉ là phiếu giả do Travis tự tạo. Không còn dịch vụ giọng bên ngoài: giọng chỉ chạy trên máy (mục 4).

Lý do: B là phương án duy nhất vừa không tốn tiền, không cần tài khoản thanh toán, vừa không để người lạ vô tình gửi phiếu thật cho bậc miễn phí. C mở cửa rủi ro riêng tư mà người dùng không thể đồng ý có hiểu biết. Giọng trình duyệt bỏ luôn một bên nhận dữ liệu sức khoẻ và một route.

## Consequences
- Dễ hơn: chi phí bằng 0; không cần theo dõi ngân sách; không route TTS, không khoá TTS, không SSML; ít bề mặt tấn công.
- Khó hơn: iterate prompt chậm (bộ đủ cần nhiều lô, có thể qua nhiều ngày; với RPD 500 một lần chạy bộ đủ chỉ mất vài phút nên có thể chạy lại vài lần; prompt vẫn đóng băng 22/12 và bộ đủ chạy 22–23/12); giám khảo không thử phiếu riêng trên prod; phải làm đường "kết quả ghi sẵn" và hai trạng thái giao diện (demo, chụp).
- Giọng không đồng đều: tuỳ máy; có thể không có giọng cục bộ cho vi, zh, ja trên một số điện thoại (nút nghe bị ẩn); giới tính giọng và mức hạ nốt không bảo đảm. Ghi vào "giới hạn đã biết" (NFR-9). OKR-6 (giọng chạy được trên iPhone và Android) có thể thấp hơn kế hoạch.
- Rủi ro còn lại: hạn mức miễn phí cạn đúng lúc chấm. Giảm bằng kết quả ghi sẵn, giới hạn IP (AD-10) và `DISABLE_API`.
- Rủi ro điều khoản: bậc miễn phí cũng chịu điều khoản "medical advice" và 18 tuổi của ADR 0002; NFR-9 thêm một dòng về dữ liệu của bậc miễn phí.
- Việc kéo theo: ba khoá Gemini (`prod`, `ci`, `local`) trong `.env.example`, Vercel (chỉ `prod`) và GitHub secret (`ci`); tệp kết quả ghi sẵn `<id>.read.json` và nhãn mô hình, ngày ghi; REQ mới về nút "Đọc lại trực tiếp" và bộ đếm lượt; sửa INV-10, NFR-5, NFR-9, OKR-5 (đối trọng), E01-REQ-19, 23; REQ mới E01-REQ-25 đến 29, E05-REQ-15, 16; E04 viết lại (REQ-03, 04, 05, 10, 11, 12, 13, 15, 16); bỏ route `tts` khỏi `02-api.md`, AD-10, AD-11, `03-security.md`, sơ đồ 01, 02, 03, 07; mã lỗi `CAPTURE_DISABLED`, `QUOTA_EXHAUSTED`; `ENABLE_CAPTURE` vào `.env.example`, bỏ `TTS_API_KEY`; cập nhật issue #7, #8, #9, #11, #14, #16, #20, #28, #31 và #32 đến #36; sửa AI-RULES §9 luật 3 (chỉ ở máy).

## Confirmation
- Hạn mức bậc miễn phí của `gemini-3.5-flash-lite` (Travis đọc ở AI Studio, 18/12/2026): **RPM 15, RPD 500, TPM 250.000 mỗi dự án** (trước đó `gemini-3.8-flash`: RPM 5, RPD 20, bỏ vì chậm và hay quá hạn, ADR 0002).
- **Tính cỡ lô và thời gian bộ đo đủ** (dự án `local`, RPD 500): chừa khoảng 100 lời gọi lề cho thử lại, còn **400 lời gọi mỗi ngày**, nên **`N` = 400 lời gọi mỗi lô**, đủ cho cả bộ trong một lần. Một phiếu tốn khoảng 1,3 lời gọi (một lời gọi mỗi trang, cộng bước viết lại ở phiếu có Kết luận chữ). Bộ 10 phiếu (~13 lời gọi), bộ 20 phiếu (~26), bộ 30 phiếu (~39): đều **trong một ngày, một lần chạy**. RPM 15 đòi cách nhau ít nhất 4 giây mỗi lời gọi (script dùng 4,5 giây); TPM 250K dư xa (mỗi lời gọi khoảng 2.000 token). Đo thật 18/12 trên 10 phiếu: trung vị 2,8 giây mỗi lời gọi, 2 trong 10 lần gọi đầu gặp 502 thoáng qua (thử lại thì qua), nên lô phải có thử lại; route `read` nhánh live tự thử lại đúng 1 lần khi gặp 502/503 (tốn thêm 1 lượt ngân sách) rồi mới về kết quả ghi sẵn (cập nhật 18/12). Hệ quả: đổi prompt chỉ tốn một lần chạy bộ đủ; vẫn nên gom thay đổi prompt và không đổi sau 22/12.
- Kết quả ghi sẵn của phiếu mẫu cho prod được sinh từ chính các lần chạy bộ đủ này, ghi mô hình và ngày; sinh lại khi đổi prompt hoặc mô hình.
- Test: chọn phiếu mẫu ở `prod` không gọi Gemini (0 lời gọi); nút "Đọc lại trực tiếp" trừ đúng một lượt, hết ngân sách 400 thì nút tắt và trả kết quả ghi sẵn; mỗi môi trường (`prod`, `ci`, `local`) dùng khoá riêng (kiểm bằng biến môi trường, không in khoá).
- Test cổng ở máy chủ: `VERCEL_ENV` bất kỳ giá trị nào khác "không đặt" với `ENABLE_CAPTURE=1` vẫn trả `403 CAPTURE_DISABLED`; chế độ local chưa đồng ý hai ô thì máy chủ từ chối (kiểm phía máy chủ, không chỉ Giao diện). Điều kiện trước phát hành: trên preview và prod, POST có ảnh bị chặn và tạo 0 lời gọi Gemini.
- Test POST trực tiếp ở cả hai route: thân có cả `sampleId` lẫn ảnh, trường lạ lồng nhau, Kết luận mẫu kèm Kết luận tuỳ ý, cờ thiếu hoặc sai, `VERCEL_ENV=production` với `ENABLE_CAPTURE=1`, `DISABLE_API=1`: request bị chặn thì 0 lời gọi Gemini; request được phép thì payload gửi đi bằng đúng dữ liệu chuẩn của fixture. Chuỗi đánh dấu giả không xuất hiện trong log, trace hay lỗi SDK. Phản hồi chứa dữ liệu Phiên có `Cache-Control: no-store`. Kiểm đường kết quả ghi sẵn trên bản dựng triển khai thật khi Gemini không dùng được.
- Test: với `ENABLE_CAPTURE=0`, `read` trả `403 CAPTURE_DISABLED` cho mọi thân có ảnh và không gọi Gemini; `sampleId` lạ hoặc kiểu `../x` trả `400`; `explain` với Kết luận chữ không trùng phiếu mẫu trả `fallback` và không gọi Gemini; với `ENABLE_CAPTURE=1` chưa đồng ý thì Giao diện không gửi; Google trả 429 thì Giao diện hiện thông báo hết hạn mức và đường kết quả ghi sẵn.
- Ảnh phiếu mẫu để hiển thị cho bước dò lại (INV-6) và hình thu nhỏ ở màn chọn được Giao diện lấy từ bản sao công khai `public/samples/` (ảnh giả, không bí mật); `read` không trả ảnh. Giá trị Gemini nhận vẫn do máy chủ nạp từ manifest.
- Ảnh và `answer.json` của `fixtures/` có trong bản dựng prod (cấu hình đưa tệp vào bản dựng của Next.js), kiểm bằng một lần `read` với `sampleId` trên preview thật.
- Test giọng: không có âm thanh trước khi bấm nghe; chỉ giọng `localService === true` được chọn; thiếu giọng thì nút nghe ẩn; không có request mạng nào do việc đọc (tab Network), và thử trên iPhone và Android khi tắt mạng vì tab Network chỉ thấy lưu lượng của trang.
- Trước khi công khai link: dự án Gemini của prod và preview không có tài khoản thanh toán (kiểm trong Console); `ENABLE_CAPTURE` trên prod là `0` (kiểm ở Vercel).
- Bảng kết quả thử giọng trên iPhone và Android (E04-S4) ghi vào ADR này trước khi nộp.

## Hướng phát triển (không làm trong hackathon)
- **Gemini qua Vertex AI** (hoặc bậc trả phí của Gemini API) khi có tài khoản thanh toán: không huấn luyện bằng dữ liệu người dùng, hạn mức cao; khi đó có thể bật chụp trên prod, giữ `ENABLE_CAPTURE` làm công tắc khẩn cấp. Cần kiểm xác thực trên Vercel (service account, Workload Identity Federation hay API key) và việc credit có trả cho mô hình đó không.
- **Giọng dịch vụ** (Google Cloud TTS hoặc tương đương) nếu giọng trình duyệt không đủ tốt; cần viết lại hợp đồng route và INV-10.

## Links
- `03-prd.md` INV-10, INV-11, OKR-5, OKR-6; `03-prd-epics.md` E01-REQ-19, 24 đến 29, E04, E05-REQ-15, 16, NFR-5, NFR-9.
- ADR 0001, 0002, 0003 (bị thay).
- Điều khoản Gemini API: https://ai.google.dev/gemini-api/terms
- Giá Gemini API: https://ai.google.dev/gemini-api/docs/pricing
- Giới hạn tốc độ: https://ai.google.dev/gemini-api/docs/rate-limits
- MDN, `SpeechSynthesisVoice.localService`: https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService
