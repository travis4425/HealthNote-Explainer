# DeepSeek review — e03-s1-bo-loc

Model: deepseek-reasoner. Diff so với: main. 3 file, 1 lượt, có gửi kèm ngữ cảnh file. Token: vào 6096 (cache 640), ra 29509. Đã lọc bỏ 0 mục confidence < 70.

> Phát hiện của DeepSeek là gợi ý. Tech Lead kiểm từng mục trên code thật rồi điền cột Kết luận (Đúng/Sai) và Lý do. Mục Sai có thể ghi lại bằng `deepseek-review --learn "<sự thật>"` để lần sau không báo lại.

## Phát hiện (4)

1. **[CAO 78] lib/filter/index.ts:35** — Số viết bằng chữ lọt bộ lọc liều
   - Kịch bản: LLM viết "Take two tablets of X daily" hoặc "uống hai viên" — LATIN_DOSE đòi \d+ nên không khớp, filter trả ok:true và lời khuyên liều được hiển thị/TTS.
   - Sửa: Thêm nhánh số bằng chữ (one..ten, một..mười, dos/tres...) vào điều kiện nhận diện liều cho en/es/vi.
2. **[TRUNG 76] lib/filter/index.ts:35** — Thiếu đơn vị 'units' nên liều insulin lọt
   - Kịch bản: "Take 10 units of insulin" khớp verb 'take' nhưng 'units' không có trong danh sách đơn vị (chỉ có u/iu và lookahead chặn 'u' vì sau là 'n'), nên filter cho qua.
   - Sửa: Thêm units?/unit (và caps, puffs, sprays) vào LATIN_DOSE.
3. **[TRUNG 72] lib/filter/index.ts:35** — Chặn nhầm mL/min, mg/mmol, g/24h
   - Kịch bản: "Use the eGFR value 60 mL/min..." hoặc "使用 eGFR 60毫升/分钟" khớp cả verb lẫn đơn vị vì exclusion chỉ loại /L, /dL; giải thích hợp lệ bị thay bằng câu an toàn.
   - Sửa: Mở rộng negative lookahead loại trừ /min, /mmol, /g, /24h, /1.73m2 cho cả LATIN_DOSE và CJK_DOSE.
4. **[TRUNG 72] lib/filter/index.ts:45** — Tách câu né lọc: verb và liều khác clause
   - Kịch bản: "Uống FAKE_A mỗi ngày. Liều 500 mg." — verb ở clause 1, đơn vị ở clause 2, vì filter đòi cả hai trong cùng clause nên trả ok:true.
   - Sửa: Kiểm tra thêm cặp verb+liều giữa các clause liền kề (hoặc toàn văn với danh sách loại trừ ngữ cảnh mẫu).

## Cần kiểm tra ngoài diff

- filterOutput/safeSentence có được gọi trên toàn bộ output LLM (trước khi hiển thị/TTS) trong pipeline không?
- Giá trị `lang` truyền vào filterOutput có được validate runtime theo đúng 5 ngôn ngữ không (nếu không, rules rỗng và filter luôn ok:true)?
- Output LLM có được đảm bảo luôn cùng ngôn ngữ `lang` không, vì filter chỉ áp rule của đúng lang đó?

## Kết luận kiểm chứng (Tech Lead)

| # | Mục | Kết luận | Lý do |
|---|---|---|---|
| 1 | lib/filter/index.ts:35 Số viết bằng chữ lọt bộ lọc liều | Đúng | "five hundred mg" lọt. Thêm danh sách số bằng chữ en, es, vi và test |
| 2 | lib/filter/index.ts:35 Thiếu đơn vị 'units' nên liều insulin lọt | Đúng | Thiếu `units?` nên insulin lọt. Đã thêm và test |
| 3 | lib/filter/index.ts:35 Chặn nhầm mL/min, mg/mmol, g/24h | Sai | mL/min, mg/mmol, g/24h cần thêm động từ dùng thuốc trong cùng câu mới bị chặn; lookahead `/dL`, `/mL` giữ nguyên; không đổi |
| 4 | lib/filter/index.ts:45 Tách câu né lọc: verb và liều khác clause | Đúng, chấp nhận | Động từ và liều khác câu thì lọt. Chặn câu liền kề làm vỡ 3 test cũ cho phép ca "Ask which medicines you take. The sample weighed 200 mg." nên giữ ranh giới câu, ghi `shortcut:` trong mã; nên soát tay thêm khi viết lại Kết luận chữ |
| K1 | filterOutput/safeSentence có được gọi trên toàn bộ output LLM (trước khi hiển thị/TTS) trong pipeline không? | Chưa | Chưa có nơi gọi: lib/explain nhận bộ lọc qua tham số, nối ở lát giao diện; test CI sẽ chạy bộ lọc trên mọi Đoạn soạn sẵn |
| K2 | Giá trị `lang` truyền vào filterOutput có được validate runtime theo đúng 5 ngôn ngữ không (nếu không, rules rỗng và filter luôn ok:true)? | Đúng | Ngôn ngữ lạ khiến rules rỗng, filter luôn ok. Đã sửa: ngôn ngữ lạ thì áp cả 5 bộ rule (fail closed), có test |
| K3 | Output LLM có được đảm bảo luôn cùng ngôn ngữ `lang` không, vì filter chỉ áp rule của đúng lang đó? | Chấp nhận | Đoạn soạn sẵn do ta viết, đúng ngôn ngữ; nhánh viết lại bị cắt. Khi bật lại phải gọi bộ lọc bằng cả 5 ngôn ngữ |
