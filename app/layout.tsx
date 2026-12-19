import type { Metadata } from "next";
import { Be_Vietnam_Pro, Noto_Sans_JP, Noto_Sans_SC } from "next/font/google";
import "./globals.css";

// next/font tải phông lúc build rồi phục vụ từ chính tên miền (font-src 'self'), không gọi Google lúc chạy.
const beVietnam = Be_Vietnam_Pro({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "latin-ext", "vietnamese"],
  display: "swap",
  variable: "--font-bvp",
});
// CJK: phông biến thiên, chia theo unicode-range nên chỉ tải mảnh có chữ dùng tới.
const notoJp = Noto_Sans_JP({ display: "swap", preload: false, variable: "--font-noto-jp" });
const notoSc = Noto_Sans_SC({ display: "swap", preload: false, variable: "--font-noto-sc" });

export const metadata: Metadata = {
  title: "HealthNote",
  description: "HealthNote Explainer",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${beVietnam.variable} ${notoJp.variable} ${notoSc.variable}`}>
      <body>{children}</body>
    </html>
  );
}
