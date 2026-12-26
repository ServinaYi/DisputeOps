import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";
import { TopBar } from "@/components/layout/TopBar";
import { FooterStrip } from "@/components/layout/FooterStrip";

export const metadata: Metadata = {
  title: "DisputeOps Agent — Ruang Kendali Investigasi Retur & Fraud",
  description:
    "Agen AI otonom untuk investigasi komplain, kalkulasi Skor Risiko Fraud deterministik, dan Gerbang Persetujuan manusia (HITL).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)] antialiased">
        <ToastProvider>
          <TopBar />
          <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 md:px-6">
            {children}
          </main>
          <FooterStrip />
        </ToastProvider>
      </body>
    </html>
  );
}
