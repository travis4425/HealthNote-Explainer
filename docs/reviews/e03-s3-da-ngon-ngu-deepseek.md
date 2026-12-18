# DeepSeek review — e03-s3-da-ngon-ngu

Model: deepseek-reasoner. Diff so với: main. 9 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 46076 (cache 640), ra 20178. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (1)

1. **[TRUNG 80] tests/explain/route-explain.test.ts:254** — Test i18n chỉ kiểm 'không phải tiếng Việt', không kiểm đúng ngôn ngữ
   - Kịch bản: Nếu `flattenPrewritten` bỏ qua `lang` và luôn trả bản en (hoặc trả nhầm giữa en/zh/es/ja), cả 4 ca vẫn xanh vì chỉ assert `direction`, `whatIs.length > 10` và không chứa chữ Việt; nhánh 'giải thích đúng ngôn ngữ' trên thực tế không được kiểm (test `prewritten-i18n.test.ts` chỉ đọc file trực tiếp, không đi qua `load.ts`).
   - Sửa: Assert nội dung `e.whatIs`/`questions` khớp đúng chuỗi của `data/prewritten/<lang>.json` (hoặc chứa từ khoá đặc trưng của từng ngôn ngữ) cho từng ca.

## Cần kiểm tra ngoài diff

- ExplainRequestSchema có ràng buộc `lang` bằng enum đúng 5 giá trị không, vì `data.lang` giờ được nội suy trực tiếp vào đường dẫn `data/prewritten/${lang}.json`?
- `buildExplanation` có khớp được các tên 'Glucose'/'葡萄糖'/'Glucosa'/'グルコース' với sourceId `medlineplus-glucose` không, hay chỉ khớp tên tiếng Việt trong data/sources.json?
- next.config có `outputFileTracingIncludes` cho `data/prewritten/*.json` không, vì đường dẫn đọc file vừa chuyển từ chuỗi literal sang template động nên có thể không được trace vào bundle serverless?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | tests/explain/route-explain.test.ts:254 Test i18n chỉ kiểm 'không phải tiếng Việt', không kiểm đúng ngôn ngữ | Đúng | Test nay so `whatIs` và phiên âm với đúng tệp `data/prewritten/<lang>.json` (mục glucose, hướng cao) |
| K1 | ExplainRequestSchema có ràng buộc `lang` bằng enum đúng 5 giá trị không, vì `data.lang` giờ được nội suy trực tiếp vào đường dẫn `data/prewritten/${lang}.json`? | Đúng một phần | Schema đã ràng buộc `lang` bằng `LangSchema` ở route; thêm `LangSchema.parse` trong loader để đường dẫn tệp không bao giờ nhận chuỗi lạ |
| K2 | `buildExplanation` có khớp được các tên 'Glucose'/'葡萄糖'/'Glucosa'/'グルコース' với sourceId `medlineplus-glucose` không, hay chỉ khớp tên tiếng Việt trong data/sources.json? | Không đúng | `sources.json` có tên en, es, ja, zh (`glucose`, `glucosa`, `グルコース`, `葡萄糖`); test 4 ngôn ngữ qua route chứng minh |
| K3 | next.config có `outputFileTracingIncludes` cho `data/prewritten/*.json` không, vì đường dẫn đọc file vừa chuyển từ chuỗi literal sang template động nên có thể không được trace vào bundle serverless? | Không đúng | `next.config.ts` đã có glob `./data/prewritten/*.json` cho `/api/v1/explain` (PR #74), khớp cả 4 tệp mới |
