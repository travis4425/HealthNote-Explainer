---
title: "ADR 0003: Google Cloud TTS làm giọng chính, giọng trình duyệt làm dự phòng"
template: decision-record
status: superseded by ADR 0007
created: 2026-12-10
updated: 2026-12-10
---

# ADR 0003: Google Cloud TTS làm giọng chính, giọng trình duyệt làm dự phòng

## Status
**Bị thay toàn phần bởi ADR 0007 (11/12/2026).** Travis không đăng ký được free trial Google Cloud nên không dùng Cloud TTS; giọng đọc chỉ là giọng của trình duyệt (Web Speech API, giọng `localService === true`), chọn giọng nữ theo ngôn ngữ nếu máy có, `pitch` xấp xỉ "hạ một nốt", ẩn nút khi thiếu giọng; buổi nghe thử 11–12/12 chuyển thành thử giọng trình duyệt trên iPhone và Android. Phần còn lại của tài liệu giữ nguyên để lưu lịch sử quyết định; không làm theo. Bản gốc: accepted (nhà cung cấp).

## Context
- Bộ phát giọng đọc Lời giải thích và thông điệp nguy hiểm bằng 5 ngôn ngữ (E04-REQ-01, 03). Giọng nữ, ấm, nhẹ nhàng, hạ giọng một nốt (E04-REQ-04, 05; OQ-E04-1).
- Văn bản gửi đi đọc chứa giá trị xét nghiệm của người dùng, tức là nội dung đọc được từ phiếu. INV-10 trong bản PRD đầu chỉ cho gửi tới Gemini.
- Giọng có sẵn của trình duyệt (Web Speech API) khác nhau theo máy; tham số `pitch` không tính theo nốt và chạy khác nhau giữa Safari iOS và Chrome Android.
- Google Cloud TTS có giọng cho vi-VN, en-US/en-GB, zh-CN, es-ES, ja-JP. Theo tài liệu Google (tra 10/12/2026), dòng giọng **Chirp 3 HD** nhận SSML `<prosody>` để chỉnh cao độ, tốc độ và âm lượng. Chưa kiểm mức −1 semitone trên từng giọng cụ thể.
- Web Speech API có cả giọng chạy từ xa: văn bản bị gửi tới máy chủ của hãng trình duyệt. Chỉ giọng có `localService === true` mới chạy trên máy.

## Decision drivers
1. Ít bên nhận dữ liệu sức khoẻ (INV-10).
2. Chất lượng giọng tiếng Việt, Trung, Nhật trên điện thoại.
3. Chỉnh được cao độ theo nốt.
4. Chi phí và công tích hợp.

## Options considered
| Lựa chọn | Ưu | Nhược |
|---|---|---|
| A. Chỉ giọng trình duyệt | Không gửi dữ liệu; miễn phí | Chất lượng tuỳ máy; khó hạ đúng một nốt; có máy thiếu giọng |
| **B. Google Cloud TTS, giọng trình duyệt dự phòng** | Cùng nhà cung cấp và tài khoản thanh toán với Gemini; giọng đồng đều | Thêm một API trả phí; giọng hay nhất có thể không chỉnh được cao độ |
| C. Azure Neural (HoaiMy), giọng trình duyệt dự phòng | Có giọng vi-VN tốt; SSML chỉnh cao độ | Thêm nhà cung cấp thứ hai nhận dữ liệu sức khoẻ |

## Decision
Chúng ta sẽ dùng **Google Cloud TTS bậc trả phí làm Bộ phát giọng chính** và **giọng có sẵn của trình duyệt làm dự phòng** khi dịch vụ lỗi (E04-REQ-10).

- **Sửa INV-10:** Máy chủ phải chỉ gửi ảnh hoặc nội dung phiếu tới Gemini API và Google Cloud TTS, cả hai ở bậc trả phí không dùng dữ liệu để huấn luyện.
- Máy chủ gọi TTS; trình duyệt không giữ khoá. Âm thanh trả về có `Cache-Control: no-store` và không lưu ở máy chủ. Chỉ gọi TTS khi người dùng bấm nghe.
- **Chỉ đọc văn bản đã qua kiểm:** Lời giải thích đã qua Bộ lọc đầu ra (ADR 0005), Kết luận chữ đúng như màn giải thích đang hiện, hoặc thông điệp nguy hiểm dựng sẵn trong bảng ngôn ngữ (E04-REQ-09). Route TTS tự chạy lại Bộ lọc đầu ra trên văn bản nhận được và từ chối nếu khớp, vì route có thể bị gọi thẳng. Không gửi Ảnh phiếu. Mọi chữ đưa vào SSML phải được escape. *(Sửa 10/12/2026, bước 7: bản đầu ghi "không gửi Kết luận chữ thô"; Travis chọn một giọng đọc cả Kết luận chữ, theo INV-10 đã sửa.)*
- **Dự phòng trình duyệt chỉ dùng giọng có `localService === true`** đúng ngôn ngữ đã chọn. NẾU không có giọng như vậy, THÌ ẩn nút nghe và nói lý do (E04-REQ-11).
- **Buổi nghe thử 11–12/12:** với mỗi ngôn ngữ, Travis nghe 2–3 giọng nữ trên iPhone và Android, và kiểm giọng đó có hạ được −1 semitone không (SSML `<prosody pitch>` hoặc `audioConfig.pitch`). NẾU giọng hay nhất của một ngôn ngữ không hạ được cao độ, THÌ Claude hỏi Travis chọn giữa giọng đó (bỏ hạ nốt, sửa E04-REQ-05 cho ngôn ngữ đó) và giọng kém hơn có hạ nốt.

Lý do: B giữ dữ liệu ở một nhà cung cấp đã nhận ảnh phiếu, và cho chất lượng đồng đều hơn A.

## Consequences
- Dễ hơn: một nhà cung cấp, một hợp đồng dữ liệu; giọng như nhau trên mọi máy.
- Khó hơn: thêm một route máy chủ và một nguồn lỗi; phải làm cả hai đường giọng (dịch vụ và trình duyệt).
- Chi phí: tính theo ký tự; phải cộng vào trần chi phí ngày (OQ-12).
- Có thể phải chấp nhận không hạ nốt ở một số ngôn ngữ nếu giọng hay nhất không hạ được.
- Máy chỉ có giọng từ xa cho một ngôn ngữ sẽ không có đường dự phòng cho ngôn ngữ đó.
- Việc kéo theo: INV-10 và bảng seams của PRD đã sửa ngày 10/12; test kiểm log route TTS không chứa văn bản đọc.

## Confirmation
- Bảng kết quả buổi nghe thử (ngôn ngữ, tên giọng, có hạ nốt không, iPhone/Android) ghi vào ADR này trước E04.
- E04 xong khi nút nghe chạy đủ ngôn ngữ trên iPhone và Android, và tắt mạng tới TTS thì rơi về giọng trình duyệt cục bộ.
- Test: không có request TTS nào trước khi bấm nghe; văn bản bị Bộ lọc đầu ra chặn không bao giờ tới route TTS; chữ có ký tự `<` và `&` không làm hỏng SSML.

## Links
- `03-prd.md` OQ-1, INV-10; `03-prd-epics.md` E04-REQ-03, 04, 05, 09, 10, 11, OQ-E04-1.
- MDN, `SpeechSynthesisVoice.localService`: https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService
- Google Cloud TTS, Chirp 3 HD: https://docs.cloud.google.com/text-to-speech/docs/chirp3-hd
- Danh sách giọng: https://docs.cloud.google.com/text-to-speech/docs/list-voices-and-types
