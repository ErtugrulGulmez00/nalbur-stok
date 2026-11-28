import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nalbur Stok",
  description: "Stok takip ve ön muhasebe sistemi",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" data-theme="light">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
