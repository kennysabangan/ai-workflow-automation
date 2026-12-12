import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://kenneth-ai-workflow.vercel.app"),
  title: "AI Lead-Qualification Agent · Kenneth Sabangan",
  description:
    "Custom-coded AI automation that replaces or extends n8n / Make / Zapier flows: an AI agent qualifies each lead and calls typed tools for your CRM, email, calendar and Slack, with human review for low-confidence leads. Built by Kenneth Sabangan, founder of ScaleSolving LLC.",
  openGraph: {
    title: "AI Lead-Qualification Agent",
    description: "Watch an AI agent qualify a lead and call CRM, email, calendar and Slack tools, step by step.",
    images: ["/images/electrician.jpg"],
  },
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
