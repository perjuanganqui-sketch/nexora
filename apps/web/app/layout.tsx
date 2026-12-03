import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Nexora — One API. Multiple Intelligences.",
    template: "%s | Nexora"
  },
  description: "Unified AI API infrastructure for verified models, transparent pricing, and developer-first access."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
