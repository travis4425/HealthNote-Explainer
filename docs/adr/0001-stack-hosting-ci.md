---
title: "ADR 0001: Next.js trên Vercel, CI bằng GitHub Actions, không dùng dịch vụ theo dõi lỗi"
template: decision-record
status: accepted
created: 2026-12-10
updated: 2026-12-10
---

# ADR 0001: Next.js trên Vercel, CI bằng GitHub Actions, không dùng dịch vụ theo dõi lỗi

## Status
accepted. Travis quyết ngày 10/12/2026 (bước 4). Trả lời OQ-7.

## Context
- Một người làm, 16 ngày tới hạn nộp 26/12/2026. Lát 0 cần stack, CI, staging và prod chạy được trước 13/12.
- Máy chủ không giữ trạng thái và không lưu, không log Ảnh phiếu hay Mục (INV-1, NFR-4). Không tài khoản (INV-2).
- Giao diện chạy trên Safari iOS và Chrome Android (NFR-2). Người dùng chủ yếu ở Việt Nam.
- INV-6 tách luồng thành hai lời gọi: đọc Ảnh phiếu (E01) và giải thích Mục đã dò (E03). Người dùng dò lại ở giữa.
- Bộ test gọi Gemini tốn tiền mỗi lần chạy; CI phải đỏ khi OKR-2 hoặc OKR-3 lớn hơn 0 (E05-REQ-07).
- Quy trình chung yêu cầu error tracking ở lát 0. Các dịch vụ error tracking thường tự thu thân request và breadcrumb.

## Decision drivers
1. Không rò nội dung phiếu (INV-1).
2. Thời gian dựng lát 0.
3. Có staging cho mỗi PR mà không tự làm hạ tầng.
4. Chi phí bằng 0 ngoài Gemini.

## Options considered
| Lựa chọn | Ưu | Nhược |
|---|---|---|
| **A. Next.js (TypeScript) trên Vercel Hobby** | Một repo cho Giao diện và API route; bản preview cho mỗi PR; gắn GitHub sẵn | Thân request tối đa 4,5 MB; Hobby chỉ cho dùng phi thương mại |
| B. Vite SPA và Hono trên Cloud Run | Cùng dự án Google Cloud với Gemini; không giới hạn 4,5 MB | Tự làm CI/CD, staging, domain: thêm khoảng một ngày |
| C. Static host và Cloudflare Workers | Nhanh, rẻ | Thêm một nhà cung cấp; runtime khác Node, thư viện Gemini cần kiểm |

Error tracking: (1) Sentry có lọc dữ liệu; (2) **chỉ log Vercel, không dịch vụ ngoài**. Bộ test có khoá API: (1) chạy tay; (2) **CI chạy khi PR đổi phần AI hoặc phiếu mẫu**; (3) mọi PR.

## Decision
Chúng ta sẽ dùng **Next.js (TypeScript) trên Vercel Hobby**, vùng hàm Singapore, **GitHub Actions** cho CI, và **không dùng dịch vụ theo dõi lỗi bên ngoài**.

- **Thời gian hàm:** Hobby cho tối đa 300 s (mặc định 300 s khi bật Fluid compute, theo tài liệu Vercel tra ngày 10/12/2026). Route đọc ảnh và route giải thích đặt `maxDuration = 60`. Giao diện tự huỷ chờ sau 45 s (E01-REQ-17, E03-REQ-12). Máy chủ huỷ lời gọi Gemini sau 40 s, ngắn hơn hạn chờ của Giao diện (nâng từ 25/30 s lên 40/45 s ngày 18/12/2026 vì tiếng Nhật chậm), để kịp trả câu dự phòng và để người dùng thử lại không bị tính phí chồng. Hai lời gọi đã tách sẵn vì INV-6. NẾU route giải thích vượt 60 s với phiếu nhiều Mục, THÌ chia Mục thành nhiều lô.
- **Máy chủ tự kiểm an toàn trước khi giải thích (INV-4, INV-5):** route giải thích luôn nhận toàn bộ Mục đã dò và Kết luận chữ của Phiên, kể cả khi chỉ xin giải thích một lô. Máy chủ chạy Bộ kiểm an toàn trên toàn bộ dữ liệu đó trước khi gọi Gemini, và không tin Mức an toàn do trình duyệt gửi. NẾU Phiên ở mức "nguy hiểm", THÌ route trả Mức an toàn và các Mục gây ra nó, với 0 lời gọi Gemini.
- **Kích thước ảnh:** mỗi request chỉ chứa một Ảnh phiếu (phiếu nhiều trang gửi từng trang). Giao diện thu nhỏ ảnh (cạnh dài khoảng 1600 px, JPEG) và kiểm kích thước sau mã hoá không quá 3 MB. Máy chủ từ chối mọi request (đọc ảnh, giải thích, TTS) trên 4 MB, và ảnh có kích thước giải mã bất thường, bằng mã lỗi riêng.
- **Log:** mỗi dòng log chỉ có mã lỗi, thời gian, số token, mô hình. Không ghi thân request hoặc response, kể cả ở nhánh lỗi SDK và quá hạn. **Mục, Kết luận chữ và Lời giải thích không bao giờ nằm trong URL hoặc query** vì log Vercel ghi URL; mọi dữ liệu phiếu đi trong thân POST. Mọi response chứa dữ liệu phiếu có `Cache-Control: no-store`.
- **CI:** mọi PR chạy lint, typecheck, unit test, test Bảng ngưỡng, Bộ kiểm an toàn và Bộ lọc đầu ra trên dữ liệu JSON (không cần khoá). PR đổi phần đọc ảnh, prompt, cấu hình mô hình, Bảng ngưỡng, Bộ kiểm an toàn, Bộ lọc đầu ra, Kho nguồn, tệp Đoạn soạn sẵn (ADR 0006) hoặc `fixtures/**` chạy thêm bộ đo độ chính xác và promptfoo có khoá. CI đỏ khi bất kỳ số nào sau đây lớn hơn 0: ca nguy hiểm bỏ sót (OKR-2), cảnh báo nguy hiểm sai, vi phạm không chẩn đoán (OKR-3) (E05-REQ-07). Job có khoá chỉ chạy cho nhánh trong repo, không chạy cho PR từ fork. CI tắt telemetry của promptfoo. Job có khoá phải đạt trước khi merge.
- **Môi trường và khoá:** preview của mỗi PR là staging; `main` là prod. Hai khoá Gemini: một cho prod, một cho preview và CI có hạn mức thấp. Khoá chỉ ở biến môi trường của Vercel và GitHub; repo có `.env.example`. Preview và CI chỉ dùng Bộ phiếu mẫu.

Lý do: A dựng lát 0 nhanh nhất và có staging theo PR miễn phí. Bỏ dịch vụ theo dõi lỗi loại hẳn một đường rò INV-1.

## Consequences
- Dễ hơn: lát 0 gần như chỉ là cấu hình; mỗi PR có link thử trên điện thoại.
- Khó hơn: lỗi trên prod chỉ thấy qua log Vercel (mã lỗi, không có ngữ cảnh). Gỡ lỗi phải tái hiện bằng Bộ phiếu mẫu.
- Ràng buộc: Hobby là phi thương mại; thương mại hoá (đã để sau) phải đổi gói. Phụ thuộc giới hạn 4,5 MB, nên phải thu nhỏ ảnh ở trình duyệt.
- Chi phí CI: một lần chạy đầy đủ khoảng 30 phiếu, ước 0,35 USD theo giá đến 31/12/2026 và 0,7 USD từ 1/1/2027 (ADR 0002). Chỉ PR đổi phần AI mới tốn.
- Việc kéo theo: test log và URL; quy tắc review cấm đưa dữ liệu phiếu vào URL.
- **Giới hạn gọi (OQ-12) phải chốt trước khi công khai link.** Bộ đếm trong bộ nhớ chỉ đúng trong một instance Vercel; nhiều instance chạy song song hoặc khởi động lại sẽ vượt giới hạn. Trần chi phí ngày phải tính cả đọc ảnh, giải thích, TTS và thử lại.

## Confirmation
- Lát 0: một PR có bản preview chạy được trên iPhone và Android.
- Test log: gửi phiếu mẫu có chuỗi đánh dấu qua route đọc ảnh và giải thích, cả nhánh thành công, lỗi và quá hạn. Log và URL không chứa chuỗi đánh dấu; mọi response của hai route có `Cache-Control: no-store`.
- Test route giải thích gọi thẳng (không qua Giao diện): Phiên có Mục nguy hiểm ở lô cuối, hoặc chỉ có Từ khoá nặng trong Kết luận chữ, trả "nguy hiểm" với 0 lời gọi Gemini.
- Mỗi loại vi phạm (bỏ sót nguy hiểm, cảnh báo sai, chẩn đoán) có một PR thử làm CI đỏ (E03-S5, E02-S4).

## Links
- `03-prd.md` OQ-7, INV-1, INV-6, NFR-4; `03-prd-epics.md` E01-REQ-17, E05-REQ-07.
- Vercel, giới hạn hàm: https://vercel.com/docs/functions/limitations
