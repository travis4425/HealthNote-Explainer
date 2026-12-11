---
title: "HealthNote Explainer — Đặc tả API của Máy chủ không giữ trạng thái"
template: api-design (BMAD)
status: draft — chờ Travis duyệt (bước 7)
created: 2026-12-10
updated: 2026-12-10
---

# HealthNote Explainer — Đặc tả API

Cha: [01-architecture.md](01-architecture.md) (AD-2, AD-4, AD-8, AD-9, AD-10). Kiểu `Item`, `Lang`, `SafetyLevel`, `Specimen`, `Direction` định nghĩa ở mục 6 của tài liệu cha.

## Mục lục
1. Người dùng API và ca dùng
2. Xác thực, cách ly, giới hạn gọi
3. Các route
4. Lỗi và trường hợp biên
5. Phiên bản
6. Test hợp đồng
7. Câu hỏi mở

## 1. Người dùng API và ca dùng

- **Người gọi duy nhất:** Giao diện HealthNote cùng origin, và Bộ test trong CI. Không có đối tác, webhook hay SDK công khai. Không hứa tương thích với bên ngoài.
- **Kết quả ghi sẵn là mặc định ở demo (ADR 0007):** `read` với `{ lang, sampleId }` trả kết quả đọc đã ghi sẵn của phiếu mẫu (kèm `recorded: { model, date }`), không gọi Gemini; thêm `live: true` thì gọi Gemini thật, trừ ngân sách 16 lời gọi mỗi ngày của `prod`, và trả `liveRemaining` (ước tính). Hết ngân sách hoặc Google trả 429 cho lời gọi `live` thì **không lỗi**: `200` với kết quả ghi sẵn, `liveRemaining: 0` và `liveExhausted: true` (ADR 0007); Giao diện tắt nút. Preview không có lượt trực tiếp: `live: true` cũng nhận kết quả ghi sẵn với `liveRemaining: 0`. `429 QUOTA_EXHAUSTED` chỉ còn cho nhánh đọc ảnh tải lên (`ENABLE_CAPTURE=1`, chạy local).
- **Cổng chế độ demo (ADR 0007):** một hàm quyết định dùng chung cho `read` và nhánh viết lại của `explain`: chụp chỉ bật khi `ENABLE_CAPTURE === "1"` và chạy local (`VERCEL_ENV` không đặt); mọi deployment ép tắt. Khi tắt, `explain` chỉ gọi Gemini với Kết luận chữ chuẩn lấy từ đáp án ở máy chủ (client chỉ để so khớp); `explain` trả thêm `quotaExhausted: false` (mặc định) hoặc `true` khi Google hết hạn mức ở bước viết lại. Đường kết quả ghi sẵn không gọi Gemini, chuyển cả Phiên nhiều trang.
- **Đồng bộ hết:** hai route là request–response. Không có hàng đợi, không callback.
- **Tải:** demo hackathon; vài chục phiên mỗi ngày. Trần thật là hạn mức Google (NFR-5).
- **Ràng buộc:** INV-1 (không lưu, không log nội dung), INV-4, INV-5 (máy chủ tự quyết Mức an toàn), INV-6 (giải thích chỉ trên bảng đã dò), INV-10.

## 2. Xác thực, cách ly, giới hạn gọi

- **Không xác thực người dùng** (INV-2). Không cookie, không token. Không có dữ liệu của người khác để cách ly: mỗi request tự chứa mọi thứ nó cần.
- **Chặn gọi chéo site từ trình duyệt:** chỉ nhận `Content-Type: application/json` (trình duyệt phải gửi preflight, máy chủ không trả header CORS nên bị chặn). NẾU có header `Origin` và nó không khớp chính xác danh sách origin của app, THÌ trả `403 FORBIDDEN_ORIGIN`. Danh sách: origin prod; origin của deployment hiện tại (từ biến `VERCEL_URL`, `VERCEL_BRANCH_URL`); `http://localhost:3000` khi dev. Không dùng mẫu `*.vercel.app`. Kiểm trên deployment thật ở lát 0. Đây chỉ chặn trình duyệt của người khác bị lợi dụng; người gọi thẳng bằng script không gửi `Origin` hoặc tự đặt nó.
- **Giới hạn gọi (AD-10):** `read` 40, `explain` 20 lời gọi mỗi IP mỗi giờ, đếm trong bộ nhớ từng instance. Vượt thì `429 RATE_LIMITED` kèm `Retry-After` (giây).
- **Tắt khẩn cấp:** `DISABLE_API=1` thì `read` và nhánh viết lại Kết luận chữ của `explain` không gọi ra ngoài. `read` trả `503 DISABLED` cho yêu cầu đọc ảnh mới (Giao diện khi đó lấy kết quả ghi sẵn của phiếu mẫu từ bundle, không qua `explain`-Gemini) (đường kết quả ghi sẵn của phiếu mẫu không gọi Gemini nên vẫn dùng được, ADR 0007); `explain` vẫn kiểm an toàn, ghép Đoạn soạn sẵn (không gọi mạng) và trả `200` đúng schema, kể cả khi `critical`; phần viết lại là `fallback`.
- **Khoá:** `GEMINI_API_KEY` chỉ ở biến môi trường máy chủ, mỗi khoá giới hạn API (Generative Language API) trong Google Cloud. Khoá prod khác khoá preview/CI.
- **Kiểm tra theo thứ tự ở mọi route:** phương thức POST → `Content-Type` → `Origin` → kích thước thân (đọc tối đa 4 MB, vượt thì dừng đọc và trả 413) → `DISABLE_API` (nếu route cần gọi ngoài) → giới hạn IP → kiểm thân bằng zod → xử lý.

## 3. Các route

Mọi response: `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`. Không có query string nào được đọc. Mọi chuỗi trong thân request có giới hạn độ dài trong schema zod.

### 3.1 `POST /api/v1/read` — đọc một trang Ảnh phiếu (E01)

Request:

```json
{
  "lang": "vi",
  "image": { "mime": "image/jpeg", "base64": "<≤ 3 000 000 ký tự>" }
}
```

- `mime` là `image/jpeg` hoặc `image/png`; máy chủ kiểm byte đầu (magic bytes) khớp `mime`.
- **Chế độ demo (ADR 0007, E01-REQ-25, 26):** khi `ENABLE_CAPTURE` không bằng `1` (mặc định, và trên prod), thân là `{ "lang": "vi", "sampleId": "vi-01" }`; máy chủ chỉ chấp nhận `sampleId` có trong bộ phiếu mẫu đã đưa vào bản dựng, tự nạp ảnh, và thân có `image` bị `403 CAPTURE_DISABLED` trước khi gọi Gemini. `sampleId` lạ: `400 BAD_REQUEST`. Khi `ENABLE_CAPTURE=1`, thân có `image` như trên. `explain` cùng cổng: khi `ENABLE_CAPTURE` không bằng `1`, nhánh viết lại Kết luận chữ chỉ gọi Gemini nếu văn bản trùng nguyên văn Kết luận chữ của một phiếu mẫu, không thì `fallback` không gọi mạng.
- Máy chủ đọc kích thước ảnh từ header ảnh, không giải mã toàn ảnh: cạnh dài phải trong 400–4096 px, cạnh ngắn ≥ 200 px; ngoài khoảng đó thì `422 IMAGE_DIMENSIONS`.
- Giao diện thu nhỏ cạnh dài còn khoảng 1600 px, JPEG; base64 tối đa 3 triệu ký tự (khoảng 2,2 MB ảnh), dưới trần 4 MB của máy chủ và 4,5 MB của Vercel. *Ghi chú: ADR 0001 ghi "không quá 3 MB sau mã hoá"; ở đây hiểu là chuỗi base64, vì base64 làm ảnh 3 MB thành 4 MB, chạm trần máy chủ.*
- Máy chủ chuyển ảnh tới Gemini như nhận được, không bỏ metadata. Việc bỏ EXIF chỉ được bảo đảm cho ảnh đi qua Giao diện (canvas); người gọi thẳng API tự chịu ảnh của mình. Thông báo riêng tư nói về luồng Giao diện.
- `lang` chỉ dùng để chọn ví dụ trong prompt; tên Mục vẫn giữ nguyên chữ phiếu (E01-REQ-09).
- Một request một trang. Phiếu nhiều trang: Giao diện gọi song song, mỗi trang một lần, và tự gộp Mục.

Lời gọi Gemini: structured output với schema dưới đây, huỷ sau 25 s. Prompt (phiên bản ghi trong `eval/`) đặt ảnh là dữ liệu, không làm theo chữ trong ảnh.

Response `200`:

```json
{
  "kind": "report",
  "items": [
    {
      "name": "Kali", "value": "6,8", "unit": "mmol/L",
      "refRange": "3,5 - 5,1", "flag": "H", "criticalRange": null,
      "specimen": "blood", "confidence": 0.93, "box": [0.08, 0.41, 0.84, 0.03]
    }
  ],
  "conclusion": "Kết luận: ..."
}
```

- `kind`: `report` (đọc được), `not_report` (không phải phiếu in chữ, ví dụ phim nền đen), `unreadable` (không đọc được phần lớn). Hai giá trị sau trả `422` với mã `NOT_A_REPORT` hoặc `UNREADABLE` thay vì `200`.
- Máy chủ kiểm đầu ra mô hình bằng zod: tối đa 120 Mục; mỗi chuỗi tối đa 200 ký tự, `conclusion` tối đa 4000; `confidence` trong 0..1; `box` trong 0..1. Sai khuôn thì `502 UPSTREAM_BAD_OUTPUT`.
- Giao diện gắn `id`, `pageId`, `edited: false` cho mỗi Mục.

### 3.2 `POST /api/v1/explain` — kiểm an toàn và giải thích (E02, E03)

Request (bảng **đã dò**, INV-6):

```json
{
  "lang": "vi",
  "items": [
    { "id": "…", "name": "Cholesterol toàn phần", "value": "5,8", "unit": "mmol/L",
      "refRange": "< 5,2", "flag": "H", "criticalRange": null, "specimen": "blood" }
  ],
  "conclusions": [ { "pageId": "…", "text": "…" } ]
}
```

- Giới hạn cho cả Phiên: tối đa 480 Mục (4 trang × 120 Mục mỗi trang của `read`), tối đa 4 Kết luận chữ (một mỗi trang), mỗi Kết luận chữ tối đa 4000 ký tự (khớp giới hạn của `read`). Vượt thì `400 BAD_REQUEST`, không cắt im lặng. Schema **không có** trường Mức an toàn; trường lạ bị bỏ (zod `strip`).
- Luôn nhận toàn bộ Phiên, không chia lô (ADR 0006 bỏ nhu cầu chia lô). Giao diện chỉ gọi khi mọi trang đã đọc và đã dò (AD-4).

Xử lý (thứ tự cố định, ADR 0006):
1. `lib/safety` xét từng Mục (AD-5, AD-6) và từng mệnh đề của mọi Kết luận chữ ([05-critical-keywords.md](05-critical-keywords.md)).
2. Phiên "nguy hiểm": trả ngay, 0 lời gọi mô hình.
3. Không nguy hiểm: ghép Đoạn soạn sẵn cho từng Mục; mệnh đề có Từ khoá nặng (bị phủ định, hoặc nằm trong cụm ngoại lệ) hiện nguyên văn. Phần còn lại của mọi trang, **không chứa bất kỳ lần khớp Từ khoá nặng nào**, được gửi Gemini **một lần** để viết lại thành **một** đoạn theo khuôn một ô, rồi qua Bộ lọc đầu ra. Bước viết lại là E03-REQ-14 (mức S): lát đầu bỏ qua, phần đó trả `fallback`.

Response `200` khi nguy hiểm:

```json
{
  "sessionLevel": "critical",
  "items": [ { "id": "…", "level": "critical" }, { "id": "…", "level": "normal" } ],
  "causes": [
    { "type": "item", "itemId": "…", "basis": "printed" },
    { "type": "clause", "pageId": "…", "start": 12, "end": 58, "keywordId": "K01" }
  ]
}
```

- `basis`: `printed` (ngưỡng in trên phiếu) hoặc `table` (Bảng ngưỡng). `start`, `end` là vị trí trong `text` của Kết luận chữ có `pageId` đó, tính theo đơn vị của `String.prototype.slice` (UTF-16); Giao diện tự cắt câu từ dữ liệu nó đang giữ.
- Không có trường `explanations` hay `conclusion` trong response này.

Response `200` khi không nguy hiểm:

```json
{
  "sessionLevel": "abnormal",
  "items": [
    {
      "id": "…", "level": "abnormal",
      "explanation": {
        "direction": "high",
        "whatIs": "…", "questions": ["…"], "phonetic": "…",
        "source": { "id": "medlineplus-cholesterol", "url": "https://medlineplus.gov/…",
                    "attribution": "Courtesy of MedlinePlus from the National Library of Medicine" }
      }
    },
    { "id": "…", "level": "unknown", "explanation": null, "reason": "unknown_level" },
    { "id": "…", "level": "normal", "explanation": null, "reason": "no_source" }
  ],
  "conclusion": {
    "verbatim": [ { "pageId": "…", "start": 0, "end": 40 } ],
    "rest": { "kind": "rewritten", "text": "…" }
  }
}
```

- `reason`: `unknown_level` (Mục "không xác định", E03-REQ-10), `no_source` (không khớp hoặc khớp nhiều đoạn Kho nguồn, E03-REQ-05), `no_direction` (không tính được hướng), `filtered` (Đoạn soạn sẵn khớp Bộ lọc đầu ra; không nên xảy ra vì đã kiểm lúc xây, nhưng vẫn chặn). Giao diện dựng câu tương ứng từ bảng ngôn ngữ.
- Ô "so với phiếu" không có trong response: Giao diện dựng từ `direction`, `value`, `unit`, `refRange` mà nó đang giữ, bằng mẫu câu trong bảng ngôn ngữ (INV-7, AD-9).
- `conclusion.verbatim`: các mệnh đề có Từ khoá nặng không nâng mức (bị phủ định hoặc trong cụm ngoại lệ); Giao diện hiện nguyên văn kèm "hãy hỏi bác sĩ về câu này" (E02-REQ-22).
- `conclusion.rest`: một đoạn cho toàn bộ phần còn lại của mọi trang. `kind` là `rewritten` (có `text`, đã qua Bộ lọc đầu ra), `fallback` (chưa làm bước viết lại, lỗi, quá hạn, sai khuôn, khớp bộ lọc, dài quá 2 lần đầu vào, hoặc `DISABLE_API`; Giao diện hiện câu dự phòng), hoặc `none` (không còn phần nào). `conclusion` là `null` khi request không có Kết luận chữ.
- Lỗi chỉ ở nhánh viết lại không làm cả route lỗi: phần đó thành `fallback`, phần còn lại vẫn trả `200` (E03-REQ-12).

### 3.3 Giọng đọc: không có route (ADR 0007)

Giọng đọc chạy hoàn toàn trên trình duyệt bằng Web Speech API (AD-11); không có route `tts`, không có khoá hay lời gọi dịch vụ giọng. Giao diện chỉ đọc văn bản đang hiện trên màn.

## 4. Lỗi và trường hợp biên

Một khuôn lỗi cho mọi route, không có chữ cho người đọc (AD-9), không lặp lại dữ liệu đã gửi:

```json
{ "error": { "code": "RATE_LIMITED", "retryable": true } }
```

| HTTP | `code` | Khi nào | `retryable` |
|---|---|---|---|
| 400 | `BAD_REQUEST` | JSON hỏng, sai schema, sai `Content-Type` | false |
| 403 | `FORBIDDEN_ORIGIN` | `Origin` lạ | false |
| 403 | `CAPTURE_DISABLED` | `ENABLE_CAPTURE` không bằng 1 mà thân `read` có ảnh | false |
| 405 | `METHOD_NOT_ALLOWED` | Không phải POST | false |
| 413 | `TOO_LARGE` | Thân > 4 MB | false |
| 422 | `IMAGE_TYPE` | Magic bytes không khớp JPEG/PNG | false |
| 422 | `IMAGE_DIMENSIONS` | Kích thước ảnh ngoài khoảng | false |
| 422 | `NOT_A_REPORT` | Mô hình báo không phải phiếu in chữ | false |
| 422 | `UNREADABLE` | Mô hình báo không đọc được | false |
| 429 | `RATE_LIMITED` | Vượt giới hạn IP; có `Retry-After` | true |
| 429 | `QUOTA_EXHAUSTED` | Google báo hết hạn mức bậc miễn phí (`RESOURCE_EXHAUSTED`); có `Retry-After` nếu Google gửi | true |
| 502 | `UPSTREAM_ERROR` | Google trả lỗi | true |
| 502 | `UPSTREAM_BAD_OUTPUT` | Đầu ra mô hình sai khuôn | true |
| 503 | `DISABLED` | `DISABLE_API=1` | true |
| 504 | `UPSTREAM_TIMEOUT` | Google quá 25 s | true |
| 500 | `INTERNAL` | Lỗi khác (đã log mã, không log nội dung) | true |

- **Gửi trùng:** không có tác dụng phụ ngoài chi phí; không cần khoá idempotency. Giao diện khoá nút gửi khi đang chờ để tránh tính phí chồng.
- **Quá hạn:** Giao diện huỷ sau 30 s; máy chủ huỷ lời gọi Google sau 25 s (ADR 0001). Người dùng thử lại thì gửi lại toàn bộ.
- **Lỗi một phần:** chỉ ở `explain` (nhánh viết lại Kết luận chữ, mục 3.2). Phiếu nhiều trang: Giao diện giữ trang đọc được, cho thử lại trang lỗi.

## 5. Phiên bản

Tiền tố `/api/v1/`. Giao diện và máy chủ phát hành cùng lúc trong một deploy nên không có giai đoạn chuyển tiếp. Thay đổi phá vỡ (bỏ trường, đổi nghĩa trường) đổi `lib/types.ts` và cả hai đầu trong cùng PR; tiền tố chỉ đổi sang `v2` NẾU có người gọi ngoài Giao diện.

## 6. Test hợp đồng

- Schema zod trong `lib/types.ts` dùng chung cho Giao diện, route và test. Không sinh `openapi.yaml` (không có người gọi ngoài).
- Test route không cần khoá: giả lập lời gọi Google, kiểm mọi dòng của bảng lỗi ở mục 4, `Cache-Control: no-store` trên mọi response kể cả lỗi.
- Test INV-1 (ADR 0001): gửi phiếu mẫu có chuỗi đánh dấu qua cả hai route ở nhánh thành công, lỗi, quá hạn; bắt mọi lời gọi `console` và `process.stdout`; không dòng nào chứa chuỗi đánh dấu.
- Test AD-4 (ADR 0001, 0006): gọi thẳng `explain` với Phiên có Mục nguy hiểm, hoặc chỉ có Từ khoá nặng, trả `critical` và 0 lời gọi mô hình; thêm trường `sessionLevel: "normal"` vào request không đổi kết quả.
- Test nhiều trang: Phiên 4 trang có Từ khoá nặng chỉ ở Kết luận chữ trang cuối trả `critical`, `causes` có đúng `pageId`; vượt 4 Kết luận chữ hoặc 480 Mục trả `400`; đúng 480 Mục thì nhận.
- Test `DISABLE_API=1`: `read` trả `503 DISABLED`; `explain` trả `200` đúng schema (Phiên nguy hiểm vẫn ra `critical`, phần viết lại là `fallback`); cả ba có 0 lời gọi Google.
- Bộ đo có khoá (E05) gọi `read` thật trên Bộ phiếu mẫu.

## 7. Câu hỏi mở
- Không có. Điểm cần kiểm khi dựng lát 0: header IP của Vercel (AD-10), giới hạn 4,5 MB còn đúng không.
