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

## Biến môi trường

Sao chép `.env.example` thành `.env.local` và điền giá trị trước khi chạy các tính năng gọi API ngoài. Danh sách biến và mô tả nằm trong [`.env.example`](.env.example).

## Vận hành: Vercel (L0-5, #11)

- **Framework Preset = Next.js.** Không bật override cho Output Directory (để trống). Project tạo với preset "Other" sẽ lỗi build `STATIC_BUILD_NO_OUT_DIR` vì Vercel coi đây là site tĩnh và đi tìm thư mục output. Sửa ở Settings → Build and Deployment: đổi preset sang Next.js và tắt override Output Directory.
- Cấu hình framework cũng nằm trong repo: [`vercel.json`](vercel.json) đặt `"framework": "nextjs"`, nên project tạo lại hoặc import lại vẫn build đúng dù preset trên giao diện chọn sai.
- Production = `main`; preview theo PR. Các cài đặt khác (vùng hàm `sin1`, Deployment Protection, tắt Analytics và Speed Insights, `NEXT_TELEMETRY_DISABLED=1`, `ENABLE_CAPTURE=0` ở Production) theo checklist trong issue #11.
