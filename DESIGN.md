---
name: HealthNote Explainer
description: Thẻ sáng nền teal nhạt, chữ Be Vietnam Pro, nhãn mức an toàn dạng viên thuốc có icon, thanh khoảng tham chiếu.
colors:
  page: "#F4F8F8"
  card: "#FFFFFF"
  rule: "#D5E2E3"
  rule-soft: "#E5EDED"
  rule-btn: "#C9DADB"
  ink: "#12302F"
  ink-soft: "#44605F"
  ink-mute: "#5B7473"
  ink-body: "#2C4A49"
  teal: "#0B6670"
  teal-deep: "#084C53"
  teal-wash: "#E3F1F2"
  teal-range: "#9DC9CD"
  ok: "#166534"
  ok-wash: "#DCFCE7"
  warn: "#92400E"
  warn-wash: "#FEF3C7"
  warn-dot: "#B45309"
  danger: "#9F1B12"
  danger-wash: "#FEE4E2"
  danger-page: "#FFF6F5"
  danger-call: "#B42318"
  unknown: "#475569"
  unknown-line: "#94A3B8"
typography:
  display:
    fontFamily: "'Be Vietnam Pro', 'Noto Sans JP', 'Noto Sans SC', system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "'Be Vietnam Pro', 'Noto Sans JP', 'Noto Sans SC', system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "'Be Vietnam Pro', 'Noto Sans JP', 'Noto Sans SC', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  value:
    fontFamily: "'Be Vietnam Pro', 'Noto Sans JP', 'Noto Sans SC', system-ui, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 700
    lineHeight: 1.1
rounded:
  card: "18px"
  list: "14px"
  button: "12px"
  pill: "999px"
  logo: "9px"
spacing:
  page-x: "20px"
  gap: "16px"
  section: "28px"
  card-pad: "18px"
components:
  button-primary:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.card}"
    rounded: "{rounded.button}"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.teal-deep}"
  button-secondary:
    backgroundColor: "{colors.card}"
    textColor: "{colors.teal-deep}"
    rounded: "{rounded.button}"
    height: "52px"
  level-normal:
    backgroundColor: "{colors.ok-wash}"
    textColor: "{colors.ok}"
    rounded: "{rounded.pill}"
  level-deviant:
    backgroundColor: "{colors.warn-wash}"
    textColor: "{colors.warn}"
    rounded: "{rounded.pill}"
  level-danger:
    backgroundColor: "{colors.danger-wash}"
    textColor: "{colors.danger}"
    rounded: "{rounded.pill}"
  card:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.card}"
    padding: "18px"
---

# Design System: HealthNote Explainer (v2)

Nguồn: bản mẫu `.scratch/ui-v2/` (4 màn khổ 390 px), Travis duyệt hướng 19/12/2026. Thay hẳn thế giới "sổ khám bệnh" cũ (monospace, góc 4–8 px, tab thẻ chỉ mục); không trộn hai bản.

## Overview

**Hướng: thẻ sáng, bình tĩnh, rõ.** Nền trang xanh teal rất nhạt, nội dung nằm trong thẻ trắng bo lớn, một màu hành động (teal), mức an toàn là viên thuốc màu có icon và chữ. Mode: Operate (một việc, một tay, ngoài sáng, người dùng có thể đang lo). Chữ chính Be Vietnam Pro: thiết kế cho tiếng Việt nên dấu thanh không dính nhau ở cỡ nhỏ; ja và zh dùng Noto Sans JP, Noto Sans SC.

Chữ thân 16 px (PRODUCT.md đặt ≥ 16 px, nên cao hơn mẫu 15 px); chữ phụ 14 px; nhãn nhỏ 13 px. Vùng chạm ≥ 44 px.

## Colors

Chiến lược Restrained: trung tính pha teal, một màu hành động, ba màu trạng thái chỉ dùng cho mức an toàn.

- **page** `#F4F8F8` nền trang · **card** `#FFFFFF` thẻ · **rule** `#D5E2E3` viền thẻ · **rule-soft** `#E5EDED` đường chia · **rule-btn** `#C9DADB` viền nút phụ.
- **ink** `#12302F` chữ · **ink-soft** `#44605F` phụ · **ink-mute** `#5B7473` phụ nhạt (≥ 4,5:1 trên page) · **ink-body** `#2C4A49` thân chữ trong thẻ.
- **teal** `#0B6670` hành động, liên kết, bước đã qua · **teal-deep** `#084C53` khi rê chuột · **teal-wash** `#E3F1F2` nền chọn · **teal-range** `#9DC9CD` đoạn khoảng in trên thanh tham chiếu.
- Mức an toàn, luôn màu + icon + chữ:
  - Bình thường: nền `#DCFCE7`, chữ `#166534`, icon dấu tick.
  - Lệch: nền `#FEF3C7`, chữ `#92400E`, icon mũi tên lên hoặc xuống; chấm giá trị trên thanh `#B45309`.
  - Nguy hiểm: nền `#FEE4E2`, chữ `#9F1B12`, icon tam giác. Màn nguy hiểm: dải đầu `#9F1B12`, nền `#FFF6F5`, nút gọi `#B42318`.
  - Không xác định hoặc chưa có nguồn: nền trắng, chữ `#475569`, viền đứt `#94A3B8`, icon dấu hỏi.

Named rules:
- **Màu không đứng một mình.** Bỏ màu đi, mức vẫn đọc được nhờ icon và chữ.
- **Đỏ dành cho nguy hiểm.** Lỗi thường dùng warn, không dùng đỏ.
- **Một màu hành động.** teal là màu nút; màu trạng thái không bao giờ làm nút (trừ nút gọi 115 trên màn nguy hiểm).

## Typography

Be Vietnam Pro 400/500/600/700, bộ con latin, latin-ext, vietnamese; Noto Sans JP và SC (phông biến thiên, tải theo mảnh unicode-range). Tự phục vụ qua `next/font` (tải lúc build, phát từ chính tên miền, `font-src 'self'`), không gọi Google lúc chạy.

- **display (h1)** 26 px, 700, dòng cao 1,2, giãn −0,02em; một h1 mỗi màn.
- **heading (h2)** 18 px, 700 (tiêu đề thẻ) · h2 mục 17–18 px · **h3** 16 px, 600.
- **body** 16 px, dòng cao 1,55, độ rộng ≤ 65 ký tự.
- **value** 34 px, 700, `tabular-nums`; số trong bảng cũng `tabular-nums`.
- Không chữ in hoa nhỏ đặt trên tiêu đề (eyebrow). Không monospace.

Tên Mục, giá trị, đơn vị giữ đúng chữ in trên phiếu, không dịch.

## Layout

Một cột tối đa 480 px, căn giữa trên máy tính (màn dò lại rộng tới 960 px, ảnh trái bảng phải từ 720 px). Đệm trang 20 px ngang; khoảng giữa khối 16–28 px; thẻ đệm 18 px. Nút hành động chính ghim cuối màn.

## Elevation & Depth

Chỉ bóng mềm có độ lệch: `0 1px 3px rgba(18,48,47,.14)` (thẻ) tới `.3` (phần nổi). Không viền phát sáng, không gradient, không thanh màu một bên, không kính mờ. Không thẻ lồng thẻ: nội dung trong thẻ ngăn bằng đường chia `rule-soft`, không bằng hộp nền.

## Shapes

Thẻ 18 · khung danh sách 14–16 · nút 12–14 · nhãn mức 999 (viên thuốc) · logo 9.

## Components

- **Đầu trang** (`AppHeader`): logo vuông teal 32 px + "HealthNote" + chip tên ngôn ngữ đang chọn (viết bằng chính ngôn ngữ đó).
- **Thanh tiến trình** (`StepProgress`): 4 đoạn (Bắt đầu · Chọn phiếu · Dò lại · Giải thích), đoạn đã tới màu teal, dòng "Bước n / 4 · tên" bên dưới; thay 4 tab cũ. Cho trình đọc màn hình: `<nav>` có nhãn, mỗi đoạn có chữ ẩn.
- **Nhãn mức** (`LevelBadge`): viên thuốc 999, icon SVG vẽ một nét + chữ, 5 mức (normal, high, low, danger, unknown). Chữ nhãn lấy từ i18n.
- **Nút**: cao 52 px (nút gọi 115: 60), bo 12; chính nền teal chữ trắng; phụ nền trắng viền `rule-btn`; vô hiệu nền `rule-soft` kèm lý do bên dưới. Nút nghe tròn 44 px.
- **Chân trang cố định** (`.actionbar`): nền trắng, đường chia trên, nút chính ở trong.
- **Thẻ** (`.card`): trắng, viền `rule`, bo 18, đệm 18, bóng mềm.
- **Thanh khoảng tham chiếu** (PR 3): đoạn teal-range = khoảng in, vạch ranh giới, chấm = giá trị (màu theo mức); chỉ vẽ khi phiếu in khoảng dạng số (INV-7); không tự đặt khoảng chuẩn.
- **Màn nguy hiểm** (PR 4): dải đầu đỏ với icon tam giác và tiêu đề, nút "Gọi 115" là `<a href="tel:115">` cao 60, dòng "hoặc số cấp cứu nơi bạn đang ở", danh sách Mục vượt ngưỡng, nút nghe, liên kết "Xem lại bảng đã dò".

## Trạng thái trình duyệt

`:focus-visible` viền 3 px teal lệch 2 px · `::selection` `#CFE6E8` · `accent-color` teal cho checkbox · `text-underline-offset: 3px`. Chuyển động chỉ đổi trạng thái ≤ 150 ms, tắt khi `prefers-reduced-motion`.

## Do's and Don'ts

### Do:
- Mức an toàn luôn màu + icon + chữ; tương phản AA cho mọi cặp màu.
- Chữ giao diện lấy từ i18n và dữ liệu thật (tên phiếu, Đoạn soạn sẵn); không chữ tạm.
- Lời miễn trừ ngắn và câu "hãy hỏi bác sĩ" ở mọi màn kết quả; mọi ví dụ gắn "PHIẾU MẪU — DỮ LIỆU GIẢ".

### Don't:
- Không monospace, không eyebrow, không gradient, không viền phát sáng, không thanh màu một bên, không thẻ lồng thẻ.
- Không hoạt ảnh trang trí, không tự phát âm thanh.
- Không minh hoạ y tế (chữ thập, tim, ống nghe) và không đặt số liệu hay phiếu thật.
