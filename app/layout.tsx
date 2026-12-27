import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import Header from "@/components/Header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "JVL Schedule",
  description: "Made by CrhistopherG (ZenCrhxs) for JVL",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Suspense fallback={<div className="h-[93px] sm:h-[73px]" />}>
          <Header />
        </Suspense>
        <main className="flex-1 w-full max-w-5xl mx-auto px-5 py-6 sm:py-8">
          <Suspense fallback={<p className="muted">Loading...</p>}>
            {children}
          </Suspense>
        </main>
      </body>
    </html>
  );
}
