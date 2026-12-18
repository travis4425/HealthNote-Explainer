# DeepSeek review — e05-s4-do-chinh-xac

Model: deepseek-chat. Diff so với: main. 7 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 10014 (cache 640), ra 193. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (0)

Sạch.

## Cần kiểm tra ngoài diff

- loadReport() đọc file bằng readFileSync trong page.tsx (server component) — trang /accuracy có được build/route động hay bị prerender tĩnh lúc build, và file eval/report/latest.json có tồn tại trong môi trường deploy không?
- LangSchema trong @/lib/types có chấp nhận đúng 5 giá trị LANGS (vi, en, zh, ja, es) không, để ACCURACY_TEXT[lang] không bao giờ undefined?
- formatRatio dùng Math.floor((part*1000)/total) — với part/total lớn (ví dụ part=1e15) có nguy cơ mất chính xác số học không, và có ràng buộc nào giới hạn giá trị count trong report thực tế không?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| K1 | loadReport() đọc file bằng readFileSync trong page.tsx (server component) — trang /accuracy có được build/route động hay bị prerender tĩnh lúc build, và file eval/report/latest.json có tồn tại trong môi trường deploy không? | Đúng | `next build` cho `/accuracy` là route động (ƒ); đọc tệp bằng đường dẫn mặc định không chắc được Vercel gói theo, nên thêm `outputFileTracingIncludes["/accuracy"]` vào `next.config.ts` |
| K2 | LangSchema trong @/lib/types có chấp nhận đúng 5 giá trị LANGS (vi, en, zh, ja, es) không, để ACCURACY_TEXT[lang] không bao giờ undefined? | Không đúng | `LangSchema` là enum đúng 5 giá trị; typecheck ép `Record<Lang, ...>` |
| K3 | formatRatio dùng Math.floor((part*1000)/total) — với part/total lớn (ví dụ part=1e15) có nguy cơ mất chính xác số học không, và có ràng buộc nào giới hạn giá trị count trong report thực tế không? | Không đúng | Số đếm là số phiếu và Mục (hàng chục); không tới 2^53 |
