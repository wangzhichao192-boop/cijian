import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "词间 · 法语复习",
  description: "在例句里复习法语，按用法记录学习足迹。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
