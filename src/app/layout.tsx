import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "CYBER LAB — академия кибербезопасности",
  description: "Интерактивная академия кибербезопасности: виртуальный Linux, лаборатории, CTF и персонаж.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="antialiased"><Providers>{children}</Providers></body>
    </html>
  );
}
