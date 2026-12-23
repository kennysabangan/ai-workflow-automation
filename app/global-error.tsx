"use client";

import "./globals.css";
import ErrorPage from "./error";

/** Replaces the whole document when the root layout itself fails. */
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="font-sans">
        <title>Something went wrong | FlowZap</title>
        <ErrorPage {...props} />
      </body>
    </html>
  );
}
