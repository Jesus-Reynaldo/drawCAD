import type { Metadata } from "next";
import { DM_Sans, DM_Mono, Syne } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
  weight: ["300", "400", "500", "600"],
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500"],
});

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  display: "swap",
  weight: ["700", "800"],
});

export const metadata: Metadata = {
  title: "drawCAD — Precision 2D CAD for the Web",
  description:
    "A modern, lightweight alternative to AutoCAD built on Next.js. Infinite canvas, snapping engine, layers, and cloud persistence.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${dmMono.variable} ${syne.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col" style={{ background: "var(--bg-base)", color: "var(--text-primary)", fontFamily: "var(--font-ui)" }}>
        {children}
      </body>
    </html>
  );
}
