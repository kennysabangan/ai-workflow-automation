import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://kenneth-ai-workflow.vercel.app"),
  title: "AI Lead-Intake Workflow Demo · Kenneth Sabangan",
  description:
    "Interactive demo of an AI lead-intake automation: capture, AI qualification, enrichment, CRM routing, personalized email, Slack alert and booking link. Built by Kenneth Sabangan, founder of ScaleSolving LLC.",
  openGraph: {
    title: "AI Lead-Intake Workflow Demo",
    description: "Watch a lead go from form to booked call in seconds, step by step.",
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
