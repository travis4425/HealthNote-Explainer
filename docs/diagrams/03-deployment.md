# 03. Sơ đồ triển khai và CI/CD

Sơ đồ trình bày luồng từ nhánh PR qua GitHub Actions và bản preview (staging) trên Vercel tới nhánh `main` (prod) tại vùng Singapore. Ghi chú rõ phạm vi chạy job có khoá API, vị trí biến môi trường, công tắc `DISABLE_API` và cách rollback.
Liên quan: E05-REQ-06, E05-REQ-07, NFR-5, OKR-2, OKR-3; ADR 0001, ADR 0002, ADR 0006.

```mermaid
flowchart TD
    DEV["Nhánh PR trong repo (hoặc PR từ fork)"]
    MAIN["Nhánh main (prod)"]

    subgraph GHA["GitHub Actions (CI)"]
        CI_FREE["Job không cần khoá: lint, typecheck, unit test, Bảng ngưỡng, Bộ kiểm an toàn, Bộ lọc đầu ra"]
        CI_KEY["Job có khoá (chỉ nhánh trong repo, không chạy cho fork): Bộ phiếu mẫu + promptfoo (tắt telemetry)"]
        GATE{"Job không cần khoá đạt? Và nếu PR thuộc diện cần job có khoá: job đó đã chạy và đạt? (0 bỏ sót nguy hiểm, 0 cảnh báo sai, 0 vi phạm OKR-3)"}
        GH_ENV["Biến môi trường GitHub: khoá Gemini preview hạn mức thấp"]
        GH_ENV -.->|"Cấp khoá"| CI_KEY
    end

    subgraph VERCEL["Vercel Hobby (vùng hàm Singapore)"]
        STG["Bản preview cho mỗi PR (staging, địa chỉ riêng mỗi PR, chỉ dùng Bộ phiếu mẫu)"]
        PROD["Bản prod (từ main), tên miền vercel.app, TLS và định tuyến do Vercel, không LB riêng"]
        VC_ENV_STG["Biến môi trường Vercel Preview: khoá Gemini preview hạn mức thấp, DISABLE_API"]
        VC_ENV_PROD["Biến môi trường Vercel Prod: khoá Gemini prod (dự án không gắn thanh toán), ENABLE_CAPTURE=0, DISABLE_API"]
        RB["Rollback: promote lại bản deploy trước trên Vercel"]

        VC_ENV_STG -.->|"Cấp cấu hình"| STG
        VC_ENV_PROD -.->|"Cấp cấu hình"| PROD
        RB -.->|"Khôi phục tức thì khi có sự cố"| PROD
    end

    DEV -->|"Mở / cập nhật PR"| CI_FREE
    DEV -->|"PR đổi đọc ảnh, prompt, cấu hình mô hình, Bảng ngưỡng, Bộ kiểm an toàn, Bộ lọc đầu ra, Kho nguồn, Đoạn soạn sẵn hoặc fixtures (chỉ nhánh trong repo)"| CI_KEY
    DEV -->|"Tự động tạo preview"| STG

    CI_FREE --> GATE
    CI_KEY --> GATE
    GATE -->|"Đạt mới cho merge"| MAIN
    GATE -->|"PR từ fork thuộc diện cần job có khoá: job không chạy nên chặn merge; người duyệt đưa thay đổi sang nhánh trong repo để chạy"| DEV
    MAIN -->|"Tự động deploy"| PROD
```
