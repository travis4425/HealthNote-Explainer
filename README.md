# HealthNote Explainer

Khung ứng dụng Next.js (App Router, TypeScript strict).

## Cài đặt

```bash
npm install
```

## Lệnh kiểm tra

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

### Chấm độ đúng đọc ảnh (`eval/score.ts`)

`npm run eval:score -- <thư mục kết quả>` so từng Mục với `fixtures/<id>.answer.json`. Quy tắc so sánh: tên không phân biệt hoa thường và khoảng trắng thừa; giá trị và đơn vị so từng chữ sau khi bỏ khoảng trắng thừa; **khoảng tham chiếu coi khoảng trắng quanh dấu gạch (`-`, `–`, `~`) là không đổi nghĩa** (`3,9 - 6,4` bằng `3,9-6,4`); dấu `<`, `>` và mọi chữ số khác vẫn phải khớp. Quy tắc thêm ngày 18/12/2026 sau khi vi-08 bị chấm sai chỉ vì khoảng trắng: số 97,6% tính lại thành 100% (41/41), không gọi lại Gemini. **Đơn vị: µ (U+00B5), μ (U+03BC) và `u` là cùng một ký hiệu micro** (`10^3/µL` bằng `10^3/uL`; quy tắc thêm cùng ngày sau khi en-04, ja-03, ja-05 bị chấm sai chỉ vì ký hiệu này; không quy đổi đơn vị khác). Bộ kiểm an toàn (`normalizeUnit`) đã coi ba ký hiệu này là một từ trước, có test cho tiểu cầu và bạch cầu. Trang `/accuracy` nêu các quy tắc này.

### Chạy bộ đo đủ và sinh báo cáo (`npm run eval`)

Cần máy chủ dev đang chạy với `ENABLE_CAPTURE=1` và cùng `GEMINI_MODEL_READER`, stdout của nó ghi ra một tệp log. Ví dụ (khoá nằm trong `.env.local`, không in ra):

```
npx next dev -p 3100 > dev.log
EVAL_SERVER_LOG=dev.log node --env-file=.env.local scripts/eval.mjs http://localhost:3100
```

Một lần chạy gọi Gemini khoảng một lượt mỗi phiếu (27 phiếu, cách nhau ≥ 4,5 s, thử lại 502/504 tối đa 2 lần), vừa hạn mức bậc miễn phí. Kết quả ghi vào `eval/report/latest.json` và hiện ở `/accuracy`: OKR-1 độ đúng; OKR-2 ca nguy hiểm bỏ sót, cảnh báo sai, ca giữa hai ngưỡng; OKR-3 vi phạm không chẩn đoán trên Đoạn soạn sẵn (5 ngôn ngữ) và bộ câu kiểm; OKR-4 thời gian trung vị và lớn nhất của lời gọi đọc; OKR-5 chi phí theo **giá niêm yết** Gemini 3.5 Flash-Lite (0,30 / 2,50 USD mỗi triệu token vào/ra, ADR 0002), token lấy từ log máy chủ (chỉ phần ghi thêm sau khi chạy, gồm lần thử lại; token suy luận có thể không nằm trong `candidatesTokenCount`). Chạy thật là 0 USD vì bậc miễn phí. **Lưu ý:** Google bậc miễn phí hay trả 502/503 thoáng qua (18/12: có lần 27/40 lượt đầu lỗi, lần sau 0 lỗi) và mỗi lần thử lại tính vào giới hạn 40 lượt/giờ của route `read`; hết thì khởi động lại máy chủ dev rồi chạy bù bằng `EVAL_REUSE=1` (dùng lại phiếu đã đọc được, cộng dồn thời gian và token). Không đặt `EVAL_SERVER_LOG` thì chi phí là "chưa đo". Lệnh thoát mã 1 khi có ca nguy hiểm bỏ sót, cảnh báo sai, vi phạm bộ lọc hoặc phiếu lỗi.

## Biến môi trường

Sao chép `.env.example` thành `.env.local` và điền giá trị trước khi chạy các tính năng gọi API ngoài. Danh sách biến và mô tả nằm trong [`.env.example`](.env.example).

## Vận hành: Vercel (L0-5, #11)

- **Framework Preset = Next.js.** Không bật override cho Output Directory (để trống). Project tạo với preset "Other" sẽ lỗi build `STATIC_BUILD_NO_OUT_DIR` vì Vercel coi đây là site tĩnh và đi tìm thư mục output. Sửa ở Settings → Build and Deployment: đổi preset sang Next.js và tắt override Output Directory.
- Cấu hình framework cũng nằm trong repo: [`vercel.json`](vercel.json) đặt `"framework": "nextjs"`, nên project tạo lại hoặc import lại vẫn build đúng dù preset trên giao diện chọn sai.
- Production = `main`; preview theo PR. Vùng hàm là `sin1`, đặt trong `vercel.json` (`regions`). Deployment Protection chỉ bảo vệ link preview và link riêng của từng deployment; tên miền production thì công khai.
- Không cài và không bật Vercel Analytics, Speed Insights (luật T2).

### Nơi đặt biến

Chỉ đặt giá trị ở các chỗ dưới đây, không dán khoá vào chat, log hay file trong repo. Danh sách biến nằm ở [`.env.example`](.env.example).

| Biến | Production (Vercel) | Preview (Vercel) | CI (GitHub) | Máy local |
|---|---|---|---|---|
| `GEMINI_API_KEY` | khoá dự án `prod` | **không đặt** | secret `GEMINI_API_KEY`, khoá dự án `ci` | `.env.local`, khoá dự án `local` |
| `GEMINI_MODEL_READER`, `GEMINI_MODEL_TEXT` | tên mô hình (đặt khi có route E01) | không đặt | không đặt | tuỳ chọn |
| `ENABLE_CAPTURE` | `0` | `0` | không đặt | `1` chỉ khi chụp phiếu giả (ADR 0007) |
| `DISABLE_API` | để trống; đặt `1` để tắt mọi lời gọi ngoài | để trống | không đặt | tuỳ chọn |
| `NEXT_TELEMETRY_DISABLED` | `1` | `1` | đã đặt trong `ci.yml` | tuỳ chọn |

Ba dự án Gemini (`prod`, `ci`, `local`), cả ba không gắn tài khoản thanh toán (ADR 0007). Bộ đo đủ `eval:batch` chạy bằng khoá `local`.

### Hạn mức Gemini

Bậc miễn phí, mô hình `gemini-3.5-flash-lite`, đọc ở AI Studio ngày 18/12/2026: **RPM 15, RPD 500, TPM 250.000 mỗi dự án** (ADR 0002, 0007). Hạn mức là trần cứng, hết thì Google trả lỗi và app trả `429 QUOTA_EXHAUSTED`; không có cảnh báo ngân sách vì không có thanh toán. Ngân sách "Đọc lại trực tiếp" của prod là 400 lời gọi mỗi ngày (chừa 100 làm lề). Chi tiết ở [ADR 0007](docs/adr/0007-che-do-demo-bac-mien-phi.md).

### Xoay khoá khi lộ (K7)

1. Thu hồi khoá trong Google AI Studio hoặc Cloud Console của dự án tương ứng (`prod`, `ci` hay `local`).
2. Tạo khoá mới trong cùng dự án, giới hạn đúng một API (K5).
3. Đặt khoá mới: `prod` ở Vercel Production (Settings, Environment Variables); `ci` bằng `gh secret set GEMINI_API_KEY`; `local` trong `.env.local`.
4. Production: redeploy để biến mới có hiệu lực. Biến đổi trên Vercel không tự áp vào deployment cũ.
5. Nếu khoá đã bị commit: gỡ khỏi lịch sử theo hướng dẫn của GitHub và coi khoá đó đã lộ, bước 1 là bắt buộc.

### Kiểm sau khi deploy

```bash
curl -sI https://healthnote-explainer.vercel.app/
```

Phải có 5 header: `Content-Security-Policy` (có `frame-ancestors 'none'`), `Referrer-Policy: no-referrer`, `Permissions-Policy`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`.
