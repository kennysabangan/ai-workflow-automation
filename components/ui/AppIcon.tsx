import { Mouse } from "lucide-react";
import { getApp } from "@/lib/zaps/apps";
import { GLYPHS } from "@/lib/zaps/glyphs";

/* Slack and Gmail are only recognizable in their full colors, so they get their own drawings. */
const SLACK: [string, string][] = [
  ["#E01E5A", "M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313z"],
  ["#36C5F0", "M8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312z"],
  ["#2EB67D", "M18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312z"],
  ["#ECB22E", "M15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z"],
];
const GMAIL: [string, string][] = [
  ["#4285F4", "M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6"],
  ["#34A853", "M120 108h14c3.32 0 6-2.69 6-6V59l-20 15"],
  ["#FBBC04", "M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2"],
  ["#EA4335", "M72 74V48l24 18 24-18v26L96 92"],
  ["#C5221F", "M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2"],
];

function Glyph({ id, color, name }: { id: string; color: string; name: string }) {
  const multi = id === "slack" ? SLACK : id === "gmail" ? GMAIL : null;
  if (multi) {
    return (
      <svg viewBox={id === "gmail" ? "52 31 88 88" : "0 0 24 24"} className="size-[56%]" aria-hidden>
        {multi.map(([fill, d]) => (
          <path key={fill} fill={fill} d={d} />
        ))}
      </svg>
    );
  }
  if (!GLYPHS[id]) return <span className="font-semibold" style={{ color }}>{name[0]}</span>;
  return (
    <svg viewBox="0 0 24 24" className="size-[56%]" aria-hidden>
      <path fill={color} d={GLYPHS[id]} />
    </svg>
  );
}

export function AppIcon({ app, size = 40, className = "" }: { app: string | null; size?: number; className?: string }) {
  const def = getApp(app);
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border bg-surface ${def ? "border-line" : "border-dashed border-line-hover"} ${className}`}
      style={{ width: size, height: size, borderRadius: size < 32 ? 6 : 8 }}
      title={def?.name}
    >
      {def ? <Glyph id={def.id} color={def.color} name={def.name} /> : <Mouse className="size-[45%] text-faint" strokeWidth={1.75} aria-hidden />}
    </span>
  );
}

/** Overlapping app squares. Shows `max` icons, then a small "+2" tile. */
export function AppChain({ apps, size = 32, max = 4, className = "" }: { apps: (string | null)[]; size?: number; max?: number; className?: string }) {
  const shown = apps.length > max ? apps.slice(0, max - 1) : apps;
  const rest = apps.length - shown.length;
  const names = apps.map((a) => getApp(a)?.name ?? "Not chosen yet").join(", ");
  return (
    <span className={`flex shrink-0 ${className}`} role="img" aria-label={`Apps: ${names}`}>
      {shown.map((a, i) => (
        <AppIcon key={i} app={a} size={size} className={i ? "-ml-2" : ""} />
      ))}
      {rest > 0 && (
        <span className="-ml-2 inline-flex items-center justify-center rounded-lg border border-line bg-soft text-xs font-medium text-muted" style={{ width: size, height: size }}>
          +{rest}
        </span>
      )}
    </span>
  );
}
