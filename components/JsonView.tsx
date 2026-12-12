import { Fragment } from "react";

// Tiny, dependency-free JSON syntax highlighter (wraps long values; never scrolls sideways).
export function JsonView({ value }: { value: unknown }) {
  const json = JSON.stringify(value, null, 2) ?? "null";
  const re = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?)/g;
  const parts: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(json))) {
    if (m.index > last) parts.push(json.slice(last, m.index));
    if (m[1] && m[2]) {
      parts.push(
        <span key={i++} className="text-indigo-700">
          {m[1]}
        </span>,
        m[2],
      );
    } else if (m[1]) {
      parts.push(
        <span key={i++} className="text-emerald-700">
          {m[1]}
        </span>,
      );
    } else if (m[3]) {
      parts.push(
        <span key={i++} className="text-rose-600">
          {m[3]}
        </span>,
      );
    } else {
      parts.push(
        <span key={i++} className="text-amber-700">
          {m[4]}
        </span>,
      );
    }
    last = re.lastIndex;
  }
  parts.push(json.slice(last));
  return (
    <pre className="font-mono text-[12.5px] leading-relaxed text-slate-600 whitespace-pre-wrap [overflow-wrap:anywhere]">
      {parts.map((p, k) => (
        <Fragment key={k}>{p}</Fragment>
      ))}
    </pre>
  );
}
