// Minimal TypeScript highlighter for a read-only snippet (server component, no dependencies).
const TOKEN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(export|const|interface|type|return|async|await|import|from|true|false|null)\b|\b(string|number|boolean|Promise|Record|unknown)\b|\b(\d+)\b/g;

export function CodeBlock({ code, filename }: { code: string; filename: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = TOKEN.exec(code))) {
    if (m.index > last) parts.push(code.slice(last, m.index));
    const cls = m[1]
      ? "text-slate-400 italic"
      : m[2]
        ? "text-emerald-700"
        : m[3]
          ? "text-violet-700 font-medium"
          : m[4]
            ? "text-sky-700"
            : "text-amber-700";
    parts.push(
      <span key={k++} className={cls}>
        {m[0]}
      </span>,
    );
    last = TOKEN.lastIndex;
  }
  parts.push(code.slice(last));
  return (
    <figure className="card min-w-0 overflow-hidden">
      <figcaption className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-slate-300" />
          <span className="size-2.5 rounded-full bg-slate-300" />
          <span className="size-2.5 rounded-full bg-slate-300" />
        </span>
        <span className="ml-2 min-w-0 truncate font-mono text-xs text-slate-600">{filename}</span>
      </figcaption>
      <pre className="p-4 font-mono text-[12px] leading-relaxed text-slate-800 whitespace-pre-wrap [overflow-wrap:anywhere] sm:p-5 sm:text-[12.5px]">
        <code>{parts}</code>
      </pre>
    </figure>
  );
}
