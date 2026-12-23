import type { ReactNode } from "react";
import { Logo } from "./ui/ui";

/** Full-screen message for a missing page or a crash. */
export function StatusPage({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
      <Logo size={40} />
      <h1 className="page-title mt-6">{title}</h1>
      <p className="mt-2 max-w-sm text-base text-balance text-muted">{text}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>
    </main>
  );
}
