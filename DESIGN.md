---
name: HealthNote Explainer
description: Sổ khám bệnh bỏ túi: giấy mẫu in, ô khai kẻ ô, con dấu mức an toàn, thẻ chỉ mục theo bước.
colors:
  paper: "#F4F8F9"
  sheet: "#FFFFFF"
  ink: "#10303A"
  ink-soft: "#46616B"
  rule: "#B8CBD1"
  rule-strong: "#5F7D88"
  form-teal: "#0D6676"
  form-teal-deep: "#094A56"
  form-teal-wash: "#E1F0F3"
  ok: "#1B6E45"
  ok-wash: "#E3F3EA"
  warn: "#8F5200"
  warn-wash: "#FBEFD9"
  danger: "#B3261E"
  danger-wash: "#FCE8E6"
  unsure-wash: "#FFF6D6"
typography:
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', 'Noto Sans', 'Hiragino Sans', 'PingFang SC', 'Microsoft YaHei', Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', 'Noto Sans', 'Hiragino Sans', 'PingFang SC', 'Microsoft YaHei', Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    letterSpacing: "0.02em"
    lineHeight: 1.4
  heading:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', 'Noto Sans', 'Hiragino Sans', 'PingFang SC', 'Microsoft YaHei', Roboto, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
  value:
    fontFamily: "ui-monospace, 'Cascadia Mono', 'SF Mono', Consolas, monospace"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
rounded:
  field: "4px"
  card: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.form-teal}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.field}"
    padding: "12px 20px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.form-teal-deep}"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.form-teal-deep}"
    rounded: "{rounded.field}"
    padding: "12px 20px"
    height: "48px"
  field-box:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "8px 12px"
  stamp-danger:
    backgroundColor: "{colors.danger-wash}"
    textColor: "{colors.danger}"
    rounded: "{rounded.field}"
---

# Design System: HealthNote Explainer

## Overview

**Hướng: sổ khám bệnh bỏ túi.** Người dùng đang cầm một tờ phiếu giấy; app là cuốn sổ nhỏ đi kèm tờ giấy đó. Mọi thứ nói giọng của một mẫu biểu in sẵn: ô khai kẻ ô với nhãn in phía trên, giá trị điền bên dưới, con dấu cho mức an toàn, thẻ chỉ mục cho bước đang làm. Bình tĩnh, rõ, không dọa, không trấn an. Mode: Operate (làm một việc, đọc được ở ngoài sáng, một tay, có thể đang lo lắng).

Cảnh dùng: ở hành lang bệnh viện hoặc ở nhà, ánh sáng bất kỳ, một tay cầm giấy một tay cầm máy, người đọc có thể lớn tuổi hoặc đọc bằng ngôn ngữ thứ hai. Vì vậy nền sáng, tương phản cao, chữ không dưới 16 px, vùng chạm không dưới 44 px.

Không dùng nền kem, phông có chân, hay màu đất. Nền là trắng lạnh pha lam xanh như giấy mẫu in; mực là xanh than; màu nhấn là xanh mực mẫu biểu.

## Colors

Chiến lược Restrained: trung tính pha xanh lam, một màu nhấn (form-teal), và ba màu trạng thái chỉ dùng cho Mức an toàn.

- **paper** `#F4F8F9` nền trang. **sheet** `#FFFFFF` mặt phiếu, ô khai, thẻ.
- **ink** `#10303A` chữ chính (tương phản 13:1 trên sheet). **ink-soft** `#46616B` chữ phụ (6:1 trên paper).
- **rule** `#B8CBD1` đường kẻ ô; **rule-strong** `#5F7D88` viền ô đang chọn, đường kẻ đậm.
- **form-teal** `#0D6676` nút chính, liên kết, thẻ chỉ mục đang chọn; **form-teal-deep** khi nhấn; **form-teal-wash** nền nhãn nhẹ.
- Trạng thái: **ok** xanh lá (bình thường), **warn** hổ phách đậm (lệch), **danger** đỏ (nguy hiểm), mỗi màu có **wash** làm nền. **unsure-wash** vàng nhạt chỉ để tô Mục độ tin cậy thấp.

Named rules:
- **Màu không đứng một mình.** Mức an toàn luôn là dấu có chữ và hình (✓, ▲, ●) cộng màu; bỏ màu đi vẫn đọc được.
- **Đỏ dành cho nguy hiểm.** Không dùng đỏ cho lỗi nhập hay nút xoá thường; lỗi thường dùng warn.
- **Một nhấn.** form-teal là màu hành động duy nhất; không dùng màu trạng thái làm nút.

## Typography

Hệ thống phông có sẵn (ngăn xếp có Noto Sans, Hiragino, PingFang, YaHei cho zh, ja). Không tải phông web: nhanh, không gửi gì ra ngoài, hỗ trợ 5 ngôn ngữ.

- **heading** 24 px đậm, một cấp tiêu đề cho mỗi màn.
- **body** 16 px, dòng cao 1,6, độ rộng dòng ≤ 60 ký tự.
- **label** 16 px đậm, giãn chữ nhẹ: nhãn in của ô khai. Không viết hoa toàn bộ (zh, ja không có chữ hoa).
- **value** 20 px đơn cách, đậm vừa: giá trị và đơn vị trong ô khai, để số thẳng cột và đọc nhanh.

Tên Mục, giá trị và đơn vị luôn giữ đúng chữ in trên phiếu, không dịch.

## Layout

Một cột, rộng tối đa 480 px, căn giữa trên máy tính; từ 360 px vẫn đủ. Ở màn dò lại, từ 720 px ảnh gốc nằm bên trái và bảng bên phải; dưới 720 px ảnh nằm trên, thu gọn được. Nhịp khoảng cách theo bậc 4/8/16/24/40. Thanh thẻ chỉ mục ghim đầu trang cho biết bước đang làm (Bắt đầu, Chụp, Dò lại, Giải thích). Nút hành động chính ghim cuối màn khi nội dung dài.

## Elevation & Depth

Phẳng như giấy in. Không đổ bóng; phân tầng bằng đường kẻ (1 px rule) và nền sheet trên paper. Ngoại lệ duy nhất: ảnh phiếu gốc có khung "kẹp góc" (bốn góc tam giác) thay cho bóng.

## Shapes

Góc nhỏ như ô biểu mẫu: field 4 px, card 8 px. Con dấu mức là khung 2 px bo 4 px; con dấu nguy hiểm nghiêng −2° (dấu duy nhất được nghiêng, chữ vẫn nằm ngang trong khung 4 px nghiêng nhẹ, không nghiêng đoạn văn).

## Components

### Buttons
Cao 48 px, chữ 16 px đậm, bo 4 px. Chính: nền form-teal, chữ trắng. Phụ: nền trắng, viền 2 px form-teal. Vô hiệu: viền rule, chữ ink-soft, kèm lý do bên dưới (ví dụ chưa tick 18 tuổi). Nút nghe: có nhãn chữ ("Nghe") cạnh biểu tượng loa, không chỉ biểu tượng.

### Ô khai (field-box)
Nhãn in phía trên (label, ink-soft), giá trị bên dưới (value) trong ô sheet viền rule-strong 1 px (đủ 3:1 làm ranh giới ô). Đang sửa: viền form-teal 2 px. **Ô không chắc** nền unsure-wash, viền đứt 2 px warn, kèm chữ "Kiểm lại dòng này".

### Con dấu mức (stamp)
Khung 2 px, chữ đậm 16 px, kèm hình: ✓ bình thường (ok), ▲ lệch (warn), ● nguy hiểm (danger, nghiêng −2°), ? không xác định (ink-soft, viền đứt).

### Thẻ Mục (item card)
Sheet, viền rule, bo 8 px. Tên Mục đúng chữ phiếu và con dấu ở hàng trên; ba ô theo khuôn cố định: **Là gì**, **Của bạn**, **Nên hỏi bác sĩ**; phiên âm ngay dưới tên; hàng cuối nguồn (liên kết MedlinePlus) và nút Nghe.

### Thẻ chỉ mục (step tabs)
Dải bốn tab như thẻ ngăn sổ; tab hiện tại nền sheet, chữ form-teal, nối liền với trang; tab đã qua có dấu ✓; tab chưa tới nhạt.

### Khung kẹp ảnh (photo frame)
Ảnh phiếu trong khung sheet với bốn góc kẹp; nút phóng to 44 px ở góc dưới phải.

### Màn nguy hiểm
Nền danger-wash, một ô lớn "115" cỡ 48 px ngay đầu, tiếp theo là "hoặc số cấp cứu nơi bạn đang ở", rồi danh sách Mục gây ra mức này, rồi nút Nghe. Không có lời giải thích nào bên dưới.

## Do's and Don'ts

### Do:
- Giữ nhãn in trên ô, giá trị dưới ô, ở mọi màn có dữ liệu.
- Luôn kèm lời miễn trừ ngắn và câu "hãy hỏi bác sĩ" ở màn kết quả.
- Hiện cả hình và chữ cho mọi trạng thái; kiểm tương phản AA mọi cặp màu.
- Để người dùng thấy ảnh gốc khi dò lại.

### Don't:
- Không đổ bóng, không gradient, không kính mờ, không thẻ lồng thẻ.
- Không dùng nền kem, phông có chân, màu đất, hay minh hoạ y tế (chữ thập, tim, ống nghe).
- Không tự phát âm thanh, không hoạt ảnh trang trí; chuyển động chỉ ở mức ≤ 150 ms cho trạng thái và tắt khi `prefers-reduced-motion`.
- Không đặt số liệu thật hay phiếu thật; mọi ví dụ gắn nhãn "PHIẾU MẪU — DỮ LIỆU GIẢ".
