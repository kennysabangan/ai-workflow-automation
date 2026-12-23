import type { Metadata } from "next";
import Link from "next/link";
import { StatusPage } from "@/components/StatusPage";

export const metadata: Metadata = { title: "Page not found | FlowZap" };

export default function NotFound() {
  return (
    <StatusPage title="Page not found" text="This address does not lead anywhere. Your Zaps are on the home page.">
      <Link href="/" className="btn-primary">
        Go to Home
      </Link>
    </StatusPage>
  );
}
