import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://kenneth-ai-workflow.vercel.app"),
  title: "AI Workflow Automation Studio · Kenneth Sabangan",
  description:
    "Run four business automations live: lead qualification, invoice processing, support triage and client onboarding. Edit the trigger data and inspect every step. Built by Kenneth Sabangan.",
  openGraph: {
    title: "AI Workflow Automation Studio",
    description: "Four business automations you can run, edit and inspect step by step. Built by Kenneth Sabangan.",
    type: "website",
    url: "/",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#faf9f7", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
