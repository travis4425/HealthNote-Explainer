---
title: "HealthNote Explainer — Khung kiến trúc và mô hình dữ liệu trong bộ nhớ"
template: arch-spine (BMAD)
status: draft — chờ Travis duyệt (bước 7)
created: 2026-12-10
updated: 2026-12-10
---

# HealthNote Explainer — Khung kiến trúc và mô hình dữ liệu trong bộ nhớ

Bước 7. Tài liệu đi kèm: [02-api.md](02-api.md) (đặc tả API), [03-security.md](03-security.md) (threat checklist), [04-thresholds.md](04-thresholds.md) (Bảng ngưỡng, OQ-2), [05-critical-keywords.md](05-critical-keywords.md) (Từ khoá nặng, Cụm phủ định, Cụm chưa loại trừ, OQ-3). Tên gọi theo [GLOSSARY.md](../../GLOSSARY.md).

## Mục lục
1. Bối cảnh và bất biến kế thừa
2. Coupling radar
3. Mô hình thiết kế và ranh giới
4. Ranh giới AI và phần xác suất
5. Quyết định AD-n
6. Mô hình dữ liệu trong bộ nhớ
7. Quy ước chung
8. Stack
9. Cấu trúc thư mục và vận hành
10. Bản đồ năng lực
11. Quyết định để sau
12. Thay đổi kéo theo cho tài liệu khác
13. Câu hỏi mở

## 1. Bối cảnh và bất biến kế thừa

PRD `03-prd.md` và `03-prd-epics.md` (chỉ ở máy của Travis), ADR 0001–0006 ở `docs/adr/`, sơ đồ bước 5 ở `docs/diagrams/` (PR #2), giao diện bước 6 ở `DESIGN.md` (PR #3).

| OKR | Passable | Good | Thiết kế này giữ bằng |
|---|---|---|---|
| OKR-1 đọc đúng | ≥ 90% | ≥ 95% | AD-3 (khuôn JSON của Bộ đọc ảnh), dò lại bắt buộc |
| OKR-2 bỏ sót nguy hiểm | 0 ảnh sạch | 0 cả ảnh xấu | AD-4, AD-5, AD-6 và [04-thresholds.md](04-thresholds.md) |
| OKR-3 không chẩn đoán | 0 (vi, en) | 0 (5 ngôn ngữ) | AD-7 (Đoạn soạn sẵn), Bộ lọc đầu ra |
| OKR-4 nhanh | ≤ 30 s | ≤ 15 s | Mỗi trang một lời gọi, Gemini huỷ sau 25 s |
| OKR-5 rẻ | ≤ 5 cent | ≤ 2 cent | Hai lời gọi mô hình mỗi phiếu (đọc, viết lại Kết luận chữ); TTS chỉ khi bấm nghe |
| OKR-6 ngôn ngữ | 2 | 5 | Bảng ngôn ngữ, AD-9 |

INV ràng buộc toàn bộ thiết kế: INV-1 (không lưu), INV-2 (không tài khoản), INV-4 và INV-5 (Mức an toàn do code quyết, nguy hiểm thì dừng), INV-6 (dò lại trước khi giải thích), INV-7 (bám tờ giấy), INV-8 (có nguồn), INV-10 (chỉ Gemini và Cloud TTS bậc trả phí), INV-12 (không chữ cứng). Không có `arch-enterprise` cha.

## 2. Coupling radar

Các ghi chú "Saved for this epic" trong PRD có bốn chỗ dùng chung giữa nhiều epic:

| Tín hiệu | Epic | Chốt ở |
|---|---|---|
| Kiểu **Mục** đi từ E01 sang E02, E03, E04, E05 | tất cả | Mục 6, `lib/types.ts` |
| Mức an toàn quyết định màn hình (E02) và việc có gọi giải thích, giọng đọc hay không (E03, E04) | E02, E03, E04 | AD-4 |
| Bảng ngôn ngữ dùng cho giao diện, câu dự phòng, thông điệp nguy hiểm, giọng đọc | E01–E05 | AD-9 |
| Bộ phiếu mẫu dùng cho test của mọi epic | E01–E05 | Mục 9, `fixtures/` |

Không có hàng đợi, sự kiện, cache, phiên máy chủ hay nhật ký kiểm toán.

## 3. Mô hình thiết kế và ranh giới

**Mô hình:** một ứng dụng Next.js. Giao diện giữ toàn bộ trạng thái; ba route API là hàm thuần trên dữ liệu nhận được (yêu cầu vào, trả lời ra, không nhớ gì). Logic an toàn là thư viện thuần TypeScript, không phụ thuộc Next.js, chạy được trong test không cần khoá.

```mermaid
flowchart TD
  UI["app/ (Giao diện, giữ Phiên)"] --> API["app/api/v1/* (3 route)"]
  API --> GUARD["lib/server/guard (giới hạn IP, DISABLE_API, kích thước, Origin)"]
  API --> READER["lib/server/reader (Bộ đọc ảnh, gọi Gemini)"]
  API --> EXPLAIN["lib/explain (Bộ ghép Lời giải thích)"]
  API --> TTSC["lib/server/tts (gọi Cloud TTS)"]
  EXPLAIN --> SAFETY["lib/safety (Bộ kiểm an toàn, code thuần)"]
  EXPLAIN --> FILTER["lib/filter (Bộ lọc đầu ra, code thuần)"]
  TTSC --> FILTER
  EXPLAIN --> REWRITE["lib/server/conclusion (viết lại Kết luận chữ, gọi Gemini)"]
  SAFETY --> DATA["data/ (Bảng ngưỡng, Từ khoá nặng, Kho nguồn, Đoạn soạn sẵn: JSON tĩnh)"]
  EXPLAIN --> DATA
  UI --> I18N["i18n/ (bảng ngôn ngữ 5 thứ tiếng)"]
  READER --> LOG["lib/server/log (chỉ trường cho phép)"]
  REWRITE --> LOG
  TTSC --> LOG
```

Hướng phụ thuộc: `lib/safety` và `lib/filter` không import gì ngoài `data/` và `lib/types`. Không module nào trong `lib/` import `app/`. Chỉ `lib/server/*` được đọc biến môi trường và gọi mạng.

**Ai giữ bản ghi:** Phiên, Ảnh phiếu, Mục, Kết luận chữ, Lời giải thích nằm trong bộ nhớ trình duyệt. Máy chủ chỉ giữ chúng trong thời gian xử lý một request. Bảng ngưỡng, Từ khoá nặng, Kho nguồn, Đoạn soạn sẵn là tệp tĩnh trong repo.

**Đo OKR:** không có telemetry từ máy người dùng (INV-1, E01 Instrumentation). Số đo đến từ Bộ test chạy trên Bộ phiếu mẫu (E05). Log máy chủ chỉ có route, mã lỗi, thời gian, số token, mô hình (AD-8).

## 4. Ranh giới AI và phần xác suất

| Bước | Ai làm | Có xác suất? | Khi mô hình lỗi, quá hạn, sai khuôn |
|---|---|---|---|
| Ảnh phiếu → Mục, Kết luận chữ | Gemini (Bộ đọc ảnh) | Có | Mã lỗi, Giao diện giữ ảnh và cho thử lại (E01-REQ-17) |
| Dò lại | Người dùng | — | — |
| Đặt Mức an toàn | `lib/safety`, code thuần | Không | Bảng ngưỡng lỗi thì máy chủ không khởi động |
| Lời giải thích từng Mục | Tra Đoạn soạn sẵn (sinh lúc xây, đã kiểm) | Không lúc chạy | Không khớp nguồn: câu "chưa có nguồn" |
| Viết lại Kết luận chữ không có Từ khoá nặng (E03-REQ-14, mức S, làm sau cùng) | Gemini, một lời gọi cho toàn bộ phần đủ điều kiện, khuôn JSON một ô | Có | Câu dự phòng từ bảng ngôn ngữ; lát đầu chỉ dùng câu dự phòng |
| Đọc to | Cloud TTS đọc mọi phần: Đoạn soạn sẵn, giá trị so với phiếu, Kết luận chữ (AD-11) | Không | Giọng trình duyệt `localService === true`, chỉ khi Cloud TTS lỗi |

- Mô hình không bao giờ quyết Mức an toàn, không chọn nguồn, không dựng ô "so với phiếu" (INV-4, ADR 0004, 0005).
- Chữ trên phiếu là dữ liệu. Prompt đặt chữ phiếu trong khối phân cách và nói rõ không làm theo chỉ thị trong đó, nhưng **an toàn không dựa vào prompt**: khuôn JSON cố định, kiểm khuôn bằng zod, người dùng dò lại so với ảnh, Bộ kiểm an toàn chạy sau dò lại, Bộ lọc đầu ra chạy sau mô hình. Chi tiết ở [03-security.md](03-security.md) mục LLM01.
- Mệnh đề có Từ khoá nặng không bao giờ được gửi tới mô hình (ADR 0006 bước 3).
- Mô hình không có công cụ, không có grounding, không có kho tệp (ADR 0002). Không có vòng lặp agent.
- Cổng chặn hồi quy: OKR-1 ≥ 90% và OKR-2, OKR-3 bằng 0 trong CI có khoá (ADR 0001). Trần chi phí: hạn mức của dự án Google Cloud chứa khoá prod (mục 9), cảnh báo ngân sách, `DISABLE_API` (NFR-5).

## 5. Quyết định AD-n

### AD-1 — Next.js trên Vercel, một repo, không DB, không dịch vụ theo dõi lỗi [ADOPTED]
- **Binds:** all
- **Prevents:** rò nội dung phiếu qua DB, storage hay error tracking.
- **Rule:** theo ADR 0001. Không thêm DB, KV, blob storage, Sentry hay analytics. Thêm bất kỳ thứ nào trong số đó cần ADR mới.

### AD-2 — Ba route POST có phiên bản `/api/v1/` [mới]
- **Binds:** E01, E02, E03, E04
- **Prevents:** dữ liệu phiếu trong URL; Giao diện và Máy chủ lệch hợp đồng.
- **Rule:** `POST /api/v1/read`, `POST /api/v1/explain`, `POST /api/v1/tts`. Thân JSON, `Content-Type: application/json` bắt buộc. Không có route GET nào nhận dữ liệu phiếu. Hợp đồng ở [02-api.md](02-api.md); kiểu dùng chung ở `lib/types.ts`, kiểm bằng zod ở cả hai đầu.

### AD-3 — Bộ đọc ảnh trả khuôn JSON cố định, giữ nguyên chữ [mới]
- **Binds:** E01, E05
- **Prevents:** mô hình tự quy đổi đơn vị, tự dịch tên Mục, tự thêm nhận xét.
- **Rule:** dùng structured output của Gemini với schema ở [02-api.md](02-api.md). Mọi trường của Mục là **chuỗi nguyên văn** in trên phiếu (giá trị "5,8" giữ dấu phẩy). Code, không phải mô hình, phân tích số. Trường `specimen` (mẫu bệnh phẩm) là giá trị liệt kê.
- **Why:** INV-7; phân tích số bằng code test được.

### AD-4 — Máy chủ tự đặt Mức an toàn ở route giải thích [ADOPTED]
- **Binds:** E02, E03, E04
- **Prevents:** trình duyệt hoặc người gọi thẳng API vượt màn nguy hiểm.
- **Rule:** theo ADR 0001 và 0006. Route giải thích nhận toàn bộ Mục đã dò và Kết luận chữ **của mọi trang**, chạy `lib/safety` trên toàn bộ dữ liệu nhận được trước mọi việc khác, không nhận trường Mức an toàn từ client (schema không có trường đó). Phiên "nguy hiểm" thì trả mức và nguyên nhân, 0 lời gọi mô hình. Máy chủ không chứng minh được người gọi thẳng đã gửi đủ trang; Giao diện chỉ cho gọi giải thích khi mọi trang đã đọc xong và đã dò (trang lỗi phải đọc lại hoặc người dùng tự bỏ trang đó).

### AD-5 — Thứ tự xét một Mục [mới]
- **Binds:** E02
- **Prevents:** hai người code hai cách hiểu E02-REQ-06, 07, 08, 09, 20.
- **Rule:** cho mỗi Mục, theo thứ tự:
  1. **Chọn ngưỡng nguy hiểm.** Quy tắc dùng chung *tra bảng*: chỉ lấy một dòng Bảng ngưỡng khi tên khớp đúng một tên gọi (đã chuẩn hoá, không khớp chuỗi con), mẫu là máu hoặc không rõ, **và** đơn vị của Mục khớp đơn vị của dòng.
     (a) Ngưỡng nguy hiểm in trên phiếu hợp lệ: phân tích được (cú pháp ở AD-6), không in đơn vị hoặc in đúng đơn vị của Mục, và khi có hai phía thì thấp < cao. Hợp lệ thì dùng nó cùng với Bảng ngưỡng (E02-REQ-07, Travis 10/12): nếu Mục *tra bảng* được thì mỗi phía lấy ngưỡng **chặt hơn** giữa ngưỡng in và dòng bảng (phía thấp lấy số lớn hơn, phía cao lấy số nhỏ hơn), phía chỉ một nguồn có thì dùng nguồn đó. Lý do: Bộ đọc ảnh có thể đọc nhầm ngưỡng in ("≥ 6,5" thành "≥ 65") làm ngưỡng lỏng đi. Sau khi ghép mà thấp ≥ cao thì ngưỡng in bị coi là đọc nhầm: bỏ nó, chỉ dùng dòng bảng. Không *tra bảng* được (mẫu nước tiểu, tên không có trong bảng) thì chỉ dùng ngưỡng in. Không hợp lệ thì coi như không có ngưỡng in.
     (b) Không có ngưỡng in hợp lệ: tên khớp Bảng ngưỡng mà mẫu là nước tiểu hoặc khác thì Mục là **"không xác định"**, dừng (Travis 10/12). Tên khớp, mẫu là máu hoặc không rõ, nhưng không có dòng cùng đơn vị: **"không xác định"**, dừng (E02-REQ-06). *Tra bảng* được: dùng dòng đó.
     (c) Tên không có trong Bảng ngưỡng (ví dụ cholesterol) và không có ngưỡng in: không có bước nguy hiểm, sang bước 3.
  2. **Xét nguy hiểm** (E02-REQ-10). Giá trị là số: chạm hoặc vượt ngưỡng (≤ thấp, ≥ cao) là "nguy hiểm". Giá trị có dấu so sánh (`< 20`, `> 400`, `≤`, `≥`) là khoảng một phía: nằm trọn trong miền nguy hiểm thì "nguy hiểm"; giao một phần với miền nguy hiểm thì "không xác định" (không loại trừ được); không giao thì sang bước 3. Số đọc được hai cách (AD-6): xét từng cách, lấy mức nặng nhất.
  3. **Bình thường hay lệch.** Giá trị là số (hoặc khoảng một phía): so với khoảng tham chiếu in trên phiếu; ngoài khoảng là "lệch", trong khoảng là "bình thường", giao một phần là "lệch". Cờ in trên phiếu chỉ cao hoặc thấp thì cũng là "lệch" (lấy mức nặng hơn khi khoảng và cờ khác nhau).
  4. Không có khoảng phân tích được và không có cờ: "không xác định". Giá trị định tính ("dương tính", "+"): theo cờ, không có cờ thì "không xác định" (E02-REQ-09, 20).
  5. **Mức của Phiên:** "nguy hiểm" nếu có Mục nào "nguy hiểm" hoặc mệnh đề nào của Kết luận chữ ra "nguy hiểm"; không thì "lệch" nếu có Mục "lệch"; không thì "không xác định" nếu có Mục "không xác định"; còn lại "bình thường". Chỉ mức "nguy hiểm" của Phiên đổi luồng (INV-5); các mức kia chỉ để tóm tắt, Giao diện vẫn hiện mức từng Mục.
- **Why:** UJ-1 cần cholesterol (ngoài Bảng ngưỡng) ra "lệch"; E02-REQ-06 chỉ nói về đơn vị của chỉ số đã có trong bảng; "> 400 mg/dL" glucose đã đủ để biết là nguy hiểm, không được rơi xuống nhánh cờ. Ngưỡng in trên phiếu vẫn dùng cho mẫu nước tiểu vì đó là ngưỡng của chính phòng xét nghiệm, không phải Bảng ngưỡng.

### AD-6 — Phân tích số thận trọng [mới]
- **Binds:** E02
- **Prevents:** "1.200" đọc thành 1,2 rồi bỏ sót tiểu cầu nguy hiểm.
- **Rule:** kiểm **toàn chuỗi** (sau khi bỏ khoảng trắng đầu cuối) theo cú pháp chặt:
  - Số: chữ số, có thể có dấu nhóm hàng nghìn (`.`, `,`, khoảng trắng thường, NBSP U+00A0, narrow NBSP U+202F; mỗi nhóm sau đúng 3 chữ số, cùng một loại dấu nhóm), có thể có phần thập phân sau dấu còn lại (`,` hoặc `.`). Ví dụ: `5,8`, `5.8`, `1 200`, `1 200,5`, `1,200.0`, `1.200,0`.
  - Chỉ có một dấu `.` hoặc `,` và đúng 3 chữ số sau nó (`1.200`, `1,200`): đọc được hai cách (1,2 và 1200), xét từng cách.
  - Tiền tố `<`, `>`, `≤`, `≥`, `<=`, `>=` trước một số: khoảng một phía (AD-5 bước 2).
  - Không khớp cú pháp nào: giá trị định tính.
  - **Gộp nhiều cách đọc:** "nguy hiểm" thắng mọi kết quả; "không xác định" (chưa loại trừ được nguy hiểm) thắng "lệch" và "bình thường"; "lệch" thắng "bình thường".
  - Khoảng tham chiếu và ngưỡng in: `a - b`, `a–b`, `a ~ b`, `< b`, `≤ b`, `> a`, `≥ a` (a, b theo cú pháp số ở trên, mỗi số một cách đọc; số đọc được hai cách thì coi như không phân tích được), có thể kèm đơn vị ở cuối; dạng khác coi như không có khoảng.

### AD-7 — Lời giải thích Mục chỉ ghép từ Đoạn soạn sẵn [ADOPTED]
- **Binds:** E03, E04
- **Rule:** theo ADR 0006. Hướng (`high`, `low`, `in_range`) do code tính từ khoảng in trên phiếu, hoặc từ cờ nếu không có khoảng. Không tính được hướng thì không có Lời giải thích, Giao diện hiện câu hỏi bác sĩ.

### AD-8 — Log chỉ có trường cho phép [ADOPTED, cụ thể hoá ADR 0001]
- **Binds:** all
- **Prevents:** rò nội dung phiếu qua log (INV-1, NFR-4).
- **Rule:** máy chủ chỉ ghi log qua `lib/server/log.ts`, hàm nhận object có đúng các trường `route`, `code`, `ms`, `model`, `tokensIn`, `tokensOut`, `rule` (mã luật của Bộ lọc đầu ra). Không trường chuỗi tự do. ESLint cấm `console.*` trong `app/api/**` và `lib/server/**` ngoài tệp này. Mọi handler bọc `try/catch`; nhánh lỗi chỉ log tên lớp lỗi hoặc mã HTTP của Google, không log `error.message`.

### AD-9 — Mọi chữ hiện ra lấy từ bảng ngôn ngữ, trừ chữ của phiếu và Đoạn soạn sẵn [ADOPTED]
- **Binds:** all
- **Rule:** INV-12. Máy chủ trả **mã** (mã lỗi, mã câu dự phòng, hướng, giá trị nguyên văn), Giao diện dựng câu bằng bảng ngôn ngữ. Máy chủ chỉ trả văn bản tự do ở hai chỗ: ô của Đoạn soạn sẵn và Kết luận chữ đã viết lại (cả hai đã qua Bộ lọc đầu ra).

### AD-10 — Giới hạn gọi theo IP trong bộ nhớ, theo route [cụ thể hoá NFR-5]
- **Binds:** E01, E03, E04
- **Rule:** đếm theo cửa sổ 1 giờ, mỗi instance một bản: `read` 40 lời gọi, `explain` 20, `tts` 60 mỗi IP; riêng `tts` còn có hạn mức **20.000 ký tự văn bản đọc** mỗi IP mỗi giờ, cộng dồn sau khi dựng câu (một phiếu đọc hết hai lượt cỡ 10.000 ký tự), vượt thì `429` và không gọi Cloud TTS. Máy chủ không biết "phiếu", nên "10 phiếu mỗi IP mỗi giờ" của NFR-5 được hiện thực là 40 lượt đọc trang (10 phiếu × tối đa 4 trang). Map giới hạn 10.000 khoá, đầy thì bỏ khoá cũ nhất. IP lấy từ header Vercel đặt (`x-forwarded-for` phần tử đầu, Vercel ghi đè giá trị client gửi; kiểm lại ở lát 0). Không log IP. Giới hạn này không chặn được người gọi trực tiếp từ nhiều IP; trần thật là hạn mức dự án phía Google (mục 9).

### AD-11 — Một giọng: Cloud TTS đọc mọi phần, chuỗi của người dùng có giới hạn [cụ thể hoá ADR 0003]
- **Binds:** E04
- **Prevents:** hai giọng khác nhau trên cùng một màn; route TTS thành dịch vụ đọc văn bản dài tuỳ ý (chi phí); văn bản có mẫu liều thuốc được đọc to.
- **Rule:** Google Cloud TTS là giọng duy nhất trên đường thường: đọc Đoạn soạn sẵn, phần "so với phiếu" (giá trị, đơn vị, khoảng in trên phiếu của người dùng) và Kết luận chữ đúng như màn giải thích đang hiện (Travis 10/12/2026, theo ADR 0003 và INV-10 đã sửa). Giọng trình duyệt `localService === true` chỉ là dự phòng khi Cloud TTS lỗi, quá hạn hoặc `DISABLE_API`. Request gồm các phần: `prewritten` (mã đoạn, hướng) và `message` (mã câu trong danh sách cho phép) gửi mã; `compare` (mỗi chuỗi ≤ 40 ký tự) và `conclusion` (≤ 1500 ký tự) gửi chuỗi. Máy chủ dựng câu từ `data/` và bảng ngôn ngữ, chạy Bộ lọc đầu ra trên mọi câu kể cả chuỗi của người dùng, escape SSML, SSML ≤ 5000 byte. Không log văn bản đọc (AD-8). Chi tiết ở [02-api.md](02-api.md) mục 3.3.
- **Why:** người dùng nghe một giọng xuyên suốt. Rủi ro còn lại (route đọc chuỗi tuỳ ý trong giới hạn độ dài) được chặn bằng giới hạn IP, hạn mức dự án Google, cảnh báo ngân sách và `DISABLE_API` ([03-security.md](03-security.md) C3). Bản trước của AD-11 (đọc phần có giá trị bằng giọng trình duyệt, theo Codex vòng 2) bị bỏ vì Travis chưa duyệt việc tách hai giọng.

## 6. Mô hình dữ liệu trong bộ nhớ

Không có DB, không ERD. Ba nơi dữ liệu tồn tại:

| Nơi | Gì | Sống bao lâu |
|---|---|---|
| Bộ nhớ JavaScript của tab (React state) | Phiên và mọi thứ bên dưới | Tới khi đóng hoặc tải lại trang |
| Bộ nhớ hàm Vercel | Thân request và response đang xử lý; map giới hạn IP (chỉ IP và bộ đếm) | Một request; map: tới khi instance tắt |
| Repo (`data/`) | Bảng ngưỡng, Từ khoá nặng, Cụm phủ định, Cụm chưa loại trừ, Kho nguồn, Đoạn soạn sẵn | Cố định theo phiên bản |

**Không dùng** `localStorage`, `sessionStorage`, IndexedDB, cookie, Cache API, service worker. Ảnh giữ dạng `Blob`; `URL.revokeObjectURL` khi bỏ ảnh hoặc làm lại. Ảnh đi qua canvas để thu nhỏ nên mất EXIF (vị trí GPS).

Kiểu chung (`lib/types.ts`), tên tiếng Anh theo GLOSSARY:

```ts
type Lang = 'vi' | 'en' | 'zh' | 'es' | 'ja';       // en-US / en-GB chỉ khác ở giọng đọc
type SafetyLevel = 'normal' | 'abnormal' | 'critical' | 'unknown';
//                 bình thường | lệch   | nguy hiểm  | không xác định
type Specimen = 'blood' | 'urine' | 'other' | 'unknown';
type Direction = 'high' | 'low' | 'in_range';

interface Session {                 // chỉ trong trình duyệt
  lang: Lang;
  ageConfirmed: boolean;            // E01-REQ-24, không lưu
  state: 'new' | 'read' | 'reviewed' | 'checked' | 'explained' | 'critical';
  pages: ReportImage[];             // 1..4
  items: Item[];
  conclusions: Conclusion[];        // mỗi trang tối đa một Kết luận chữ
  result: ExplainResult | null;     // trả lời của /api/v1/explain
}

interface ReportImage {
  id: string;                       // crypto.randomUUID()
  blob: Blob;                       // JPEG sau thu nhỏ
  width: number; height: number;
  status: 'pending' | 'read' | 'error';  // còn trang 'pending' hoặc 'error' thì chưa cho giải thích
}

interface Item {                    // Mục; mọi chuỗi là nguyên văn trên phiếu
  id: string;                       // do Giao diện tạo
  pageId: string;
  name: string;
  value: string;                    // "5,8", "< 0,5", "dương tính"
  unit: string | null;
  refRange: string | null;          // khoảng tham chiếu in trên phiếu
  flag: string | null;              // cờ in trên phiếu: "H", "L", "↑", "*"
  criticalRange: string | null;     // ngưỡng nguy hiểm in trên phiếu (nếu có)
  specimen: Specimen;               // mới, Travis 10/12
  confidence: number;               // 0..1, chỉ để tô nổi (E01-REQ-12)
  box?: [number, number, number, number]; // [x, y, w, h] tỉ lệ 0..1 (E01-REQ-11, S)
  edited: boolean;
}

interface Conclusion { pageId: string; text: string }   // Kết luận chữ nguyên văn
```

Kiểu trả về của giải thích (`ExplainResult`) và lỗi ở [02-api.md](02-api.md).

Tệp tĩnh trong `data/` (JSON, kiểm bằng zod lúc khởi động và trong test):

| Tệp | Một bản ghi | Khoá |
|---|---|---|
| `thresholds.json` | `{ analyte, names[], units[], low?, high?, sources[], note? }` | `analyte` + đơn vị |
| `severe-keywords.json` | `{ id, concept, lang, terms[], exceptions[], source }` | `id` |
| `cues.json` | `{ lang, negationBefore[{ text, maxGap? }], negationAfter[], unresolvedDouble[], unresolvedSuspicion[], affirmative[], openers[], terminators[] }` | `lang` |
| `sources.json` (Kho nguồn) | `{ sourceId, analyte, names[], textEn, url, copiedAt, reuseBasis, attribution }` | `sourceId` |
| `prewritten/<lang>.json` | `{ sourceId, direction, whatIs, questions[], phonetic, model, generatedAt }` | `sourceId` + `direction` |

Ràng buộc kiểm lúc khởi động (E02-REQ-15): mỗi dòng ngưỡng có ít nhất một nguồn có URL; `low < high` khi có cả hai; không có hai dòng trùng (chỉ số, đơn vị); mỗi tên gọi chỉ thuộc một chỉ số; mỗi `sourceId` của Đoạn soạn sẵn có trong Kho nguồn. Sai thì `instrumentation.ts` ném lỗi và máy chủ không khởi động.

**Chuẩn hoá tên và đơn vị** (dùng chung cho Bảng ngưỡng và Kho nguồn): NFKC, chữ thường, gộp khoảng trắng, bỏ dấu `:` cuối; bỏ phần trong ngoặc, nếu phần còn lại không khớp thì thử phần trong ngoặc (`Kali (K+)`). Đơn vị: `µ`, `μ`, `u` là một; bỏ khoảng trắng; `×`, `x`, `*` trước `10` là một; chỉ số trên (`10⁹`) thành `10^9`. Đơn vị đồng nghĩa khai báo **theo từng dòng**, không có bảng đồng nghĩa chung (ví dụ `mEq/L` = `mmol/L` chỉ đúng với kali, natri, bicarbonat).

## 7. Quy ước chung

| Việc | Quy ước |
|---|---|
| Tên | Tên tiếng Việt trong tài liệu, tên tiếng Anh theo GLOSSARY trong code; tệp `kebab-case` |
| Định danh | `crypto.randomUUID()` ở trình duyệt; máy chủ không sinh định danh lưu lại |
| Số | Giá trị Mục giữ chuỗi; chỉ `lib/safety` phân tích số (AD-6) |
| Lỗi | Một khuôn `{ error: { code, retryable } }`, không có chữ cho người đọc (AD-9) |
| Header response | Mọi route API: `Cache-Control: no-store`, `Content-Type` đúng loại |
| Cấu hình | Biến môi trường chỉ đọc trong `lib/server/env.ts`, kiểm bằng zod lúc khởi động; danh sách ở `.env.example` |
| Log | AD-8 |
| Chữ hiển thị | AD-9; React tự escape; cấm `dangerouslySetInnerHTML` |
| Thời gian chờ | Giao diện huỷ sau 30 s; máy chủ huỷ lời gọi Google sau 25 s; `maxDuration = 60` |
| Test | Vitest cho `lib/`; test logic an toàn không cần khoá, chạy mọi PR |

## 8. Stack

Phiên bản cụ thể chốt ở lát 0 bằng `create-next-app@latest` và ghi trong `package.json`; tài liệu này không ghim số phiên bản chưa kiểm trên web.

| Tên | Vai trò |
|---|---|
| Next.js (App Router), TypeScript strict | Giao diện và route API (ADR 0001) |
| `@google/genai` | Gọi Gemini; `gemini-3.8-flash` cố định qua biến môi trường (ADR 0002) |
| Cloud Text-to-Speech REST v1 qua `fetch` | Không thêm SDK cho một lời gọi |
| zod | Kiểm thân request, đầu ra mô hình, tệp `data/` |
| Vitest | Unit test |
| promptfoo | Bộ đo "không chẩn đoán" (E05) |
| ESLint | Có luật cấm `console.*` (AD-8) và `dangerouslySetInnerHTML` |

## 9. Cấu trúc thư mục và vận hành

```
app/                      Giao diện (màn theo docs/ui), app/api/v1/{read,explain,tts}/route.ts
lib/types.ts              kiểu chung (mục 6)
lib/safety/               Bộ kiểm an toàn: parse.ts, items.ts, conclusion.ts, index.ts
lib/filter/               Bộ lọc đầu ra
lib/explain/              ghép Lời giải thích
lib/server/               env.ts, log.ts, guard.ts, reader.ts, conclusion.ts, tts.ts
data/                     tệp tĩnh (mục 6)
i18n/                     bảng ngôn ngữ vi, en, zh, es, ja
fixtures/                 Bộ phiếu mẫu (E05), không phiếu thật
tests/                    test logic an toàn, bộ lọc, log, route
eval/                     bộ đo độ chính xác và promptfoo
```

- **Môi trường:** preview của mỗi PR là staging, `main` là prod (ADR 0001). Bật Vercel Deployment Protection cho preview để link preview không công khai.
- **Chi phí:** hạn mức Gemini và Cloud TTS tính theo **dự án** Google Cloud, không theo khoá (Cloud TTS công bố hạn mức theo phút). Vì vậy khoá prod nằm ở một dự án riêng, khoá preview/CI ở dự án khác. Ở dự án prod: hạ hạn mức request (theo ngày nếu Console cho, không thì theo phút) và bật cảnh báo ngân sách; ghi hạn mức thực tế đã đặt vào README. NẾU không đặt được trần theo ngày, THÌ dùng chế độ dự phòng của NFR-5 (cảnh báo ngân sách cộng `DISABLE_API`). `DISABLE_API=1` tắt mọi lời gọi ngoài: `read` và `tts` trả `503 DISABLED`; `explain` vẫn kiểm an toàn và trả `200` đúng schema (kể cả khi `critical`), phần viết lại Kết luận chữ thành `fallback`. Kiểm trên deployment thật rằng cả ba đường gọi ngoài (đọc ảnh, viết lại, TTS) có 0 lời gọi Google.
- **Cổng trước khi phát hành:** CI theo ADR 0001; trước khi công khai link: checklist ở [03-security.md](03-security.md) mục 6.
- **Sao lưu, mở rộng:** không có dữ liệu để sao lưu; Vercel tự mở rộng (giới hạn IP vì vậy chỉ đúng trong từng instance, đã chấp nhận ở NFR-5).

## 10. Bản đồ năng lực

| Epic | Nằm ở | AD |
|---|---|---|
| E01 Đọc phiếu, dò lại | `app/` (màn chụp, dò lại), `app/api/v1/read`, `lib/server/reader.ts` | AD-2, 3, 8, 10 |
| E02 Ranh giới an toàn | `lib/safety`, `data/thresholds.json`, `data/severe-keywords.json`, `data/cues.json` | AD-4, 5, 6 |
| E03 Giải thích có nguồn | `app/api/v1/explain`, `lib/explain`, `lib/filter`, `lib/server/conclusion.ts`, `data/sources.json`, `data/prewritten/` | AD-4, 7, 9 |
| E04 Giọng đọc | `app/api/v1/tts`, `lib/server/tts.ts`, Web Speech ở Giao diện | AD-2, 9, 10, 11 |
| E05 Đo và công bố | `fixtures/`, `eval/`, trang "Về độ chính xác" | AD-3, 8 |

## 11. Quyết định để sau

| Gì | Epic | Khi nào xét lại |
|---|---|---|
| Tên giọng từng ngôn ngữ, mức hạ cao độ | E04 | Sau buổi nghe thử 11–12/12 (ADR 0003) |
| Đổi viết lại Kết luận chữ sang Flash-Lite | E03 | Phép đo 11/12 (ADR 0002) |
| Ngưỡng độ tin cậy để tô nổi Mục, ngưỡng độ nét và độ sáng ảnh | E01 | Sau khi có 10 phiếu mẫu đầu |
| Viết lại Kết luận chữ bằng Gemini (E03-REQ-14, mức S) | E03 | Sau khi test an toàn của E02, E03 xanh; trước đó Kết luận chữ không có Từ khoá nặng hiện câu dự phòng |
| Header CSP cụ thể (nonce cho script của Next.js) | lát 0 | Khi dựng lát 0 |

## 12. Thay đổi kéo theo cho tài liệu khác

| Tài liệu | Sửa gì | Ở đâu |
|---|---|---|
| Sơ đồ 05 (PR #2) | Tách "tên ngoài Bảng ngưỡng" khỏi "tên trong bảng nhưng sai đơn vị hoặc mẫu nước tiểu" (AD-5); thêm khoảng một phía; thêm phạm vi phủ định theo từng lần khớp | Đã sửa trên nhánh PR #2 (10/12/2026) |
| Sơ đồ 08 (PR #2) | Mục thêm `specimen`; Kết luận chữ theo trang (`pageId`) | Đã sửa trên nhánh PR #2 (10/12/2026) |
| Sơ đồ 07 (PR #2) | Một giọng Cloud TTS cho mọi phần, giọng trình duyệt chỉ dự phòng (AD-11) | Đã sửa trên nhánh PR #2 (10/12/2026) |
| `03-prd-epics.md` (chỉ ở máy) | E01-REQ-07 thêm mẫu bệnh phẩm; E02-REQ-03 quy tắc ngưỡng; E02-REQ-22 phủ định trước hoặc sau (đã sửa 10/12); E02-REQ-09, 20 thêm khoảng một phía; NFR-5 ghi 40 lượt đọc trang | Đã sửa (10/12/2026) |
| ADR 0003 | Hợp đồng route TTS theo AD-11; bỏ câu "không gửi Kết luận chữ thô" | Đã sửa trong PR này |

## 13. Câu hỏi mở
- Đã đóng 10/12/2026: ngưỡng in đọc nhầm (DeepSeek soát PR #2, K1) → lấy ngưỡng chặt hơn (AD-5 bước 1a); nghi ngờ dưới phủ định → tách hai loại (05 mục 2a); danh sách OQ-3 duyệt; 4 rủi ro ở 03 mục 4 chấp nhận.
- Còn mở: I6 (03 mục 7).
- Xem thêm [03-security.md](03-security.md) mục 7 và [05-critical-keywords.md](05-critical-keywords.md) mục 6.
