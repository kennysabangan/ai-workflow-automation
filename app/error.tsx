"use client";

import { useEffect } from "react";
import { StatusPage } from "@/components/StatusPage";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <StatusPage title="Something went wrong" text="The page stopped working. Try again, or email hello@scalesolving.com if it keeps happening.">
      <button type="button" onClick={retry} className="btn-primary">
        Try again
      </button>
      <a href="mailto:hello@scalesolving.com" className="btn-outline">
        Email us
      </a>
    </StatusPage>
  );
}
