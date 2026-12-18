## Tóm tắt thay đổi
- 

## Kiểm tra an toàn & review
- Kết quả deepseek-review --deep (bắt buộc nếu đổi bảng ngưỡng, từ khoá, dấu hiệu hoặc lib/safety): ...
- Test đã chạy: `npx vitest run`

## Deploy note
- env: không đổi
- migration: không
- smoke: mở `/`, kiểm tra luồng chính
- rollback: revert commit / redeploy bản trước
- risk: thấp
