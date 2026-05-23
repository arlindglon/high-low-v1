import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Roulette AI Predictor - Danger Dozen System v2.0",
  description: "AI-powered roulette prediction system using Danger Dozen analysis, pattern detection, and Markov chain learning. Features 3 independent prediction systems with real-time win/miss tracking.",
  keywords: ["roulette", "AI predictor", "danger dozen", "pattern detection", "Markov chain", "casino strategy"],
  authors: [{ name: "Roulette AI Predictor" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "Roulette AI Predictor - Danger Dozen System v2.0",
    description: "AI-powered roulette prediction with 3 independent systems and Markov chain learning",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Roulette AI Predictor - Danger Dozen System",
    description: "AI-powered roulette prediction with 3 independent systems and Markov chain learning",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
