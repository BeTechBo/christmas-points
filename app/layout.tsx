import type { Metadata, Viewport } from "next";
import { Noto_Sans_Arabic, Cinzel } from "next/font/google";
import "./globals.css";

const notoArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  variable: "--font-arabic",
  weight: ["400", "600", "700", "900"],
});

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  weight: ["400", "600", "700", "900"],
});

export const metadata: Metadata = {
  title: "نظام نقاط القوافل - احتفال عيد الميلاد",
  description: "نظام نقاط احتفال عيد الميلاد - قافلة فارس، بابل، شبا، العربية",
};

export const viewport: Viewport = {
  themeColor: "#9E1B1B",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${notoArabic.variable} ${cinzel.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
