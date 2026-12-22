import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

const description =
  "Build a Zap, press Test and watch every step run. A Zapier-style automation app with ready-made Zaps for leads, invoices, support and new clients. Built by Kenneth Sabangan.";

export const metadata: Metadata = {
  metadataBase: new URL("https://kenneth-ai-workflow.vercel.app"),
  title: "FlowZap · Kenneth Sabangan",
  description,
  openGraph: { title: "FlowZap: automate the busywork", description, type: "website", url: "/" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
