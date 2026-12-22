"use client";

import { motion } from "motion/react";
import { useSyncExternalStore } from "react";
import { TEMPLATES } from "@/lib/zaps/seed";
import { ago, appsOf, useStore } from "../store";
import { AppChain } from "../ui/AppIcon";
import { useMedia } from "../ui/hooks";
import { SPRING } from "../ui/ui";
import { TemplateCard, ZapMenu, ZapSwitch } from "./shared";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

export function HomeView() {
  const { zaps, totals } = useStore();
  const wide = useMedia("(min-width: 640px)", true);
  const hello = useSyncExternalStore(
    () => () => {},
    greeting,
    () => "Good morning",
  );
  const hours = Math.round(totals.minutes / 60);
  const tiles = [
    ["Zaps on", String(zaps.filter((z) => z.on).length)],
    ["Tasks automated this month", totals.tasks.toLocaleString("en-US")],
    ["Time saved", `~${hours} hrs`],
  ];

  return (
    <div className="page">
      <h1 className="page-title">{hello}</h1>
      <p className="mt-1 text-base text-muted">Your Zaps saved about {hours} hours this month.</p>

      <dl className="mt-6 grid gap-3 sm:grid-cols-3 sm:gap-4">
        {tiles.map(([label, value], i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: i * 0.06 }} className="card flex items-center justify-between gap-3 px-5 py-4 sm:flex-col-reverse sm:items-start sm:justify-end sm:gap-1">
            <dt className="text-[13px] font-medium text-muted">{label}</dt>
            <dd className="text-2xl leading-8 font-semibold tabular-nums sm:text-[28px] sm:leading-9">{value}</dd>
          </motion.div>
        ))}
      </dl>

      <section aria-labelledby="your-zaps" className="mt-8">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="your-zaps" className="text-base font-semibold">
            Your Zaps
          </h2>
          <a href="#/zaps" className="text-sm font-semibold text-orange-hover hover:underline">
            See all Zaps
          </a>
        </div>
        <ul className="card divide-y divide-line">
          {zaps.slice(0, 6).map((zap) => (
            <li key={zap.id} className="relative flex items-center gap-3 px-3.5 py-3 transition-colors first:rounded-t-lg last:rounded-b-lg hover:bg-row sm:gap-4 sm:px-5">
              <AppChain apps={appsOf(zap)} size={32} max={wide ? 4 : 2} className="sm:w-[116px]" />
              <div className="min-w-0 flex-1">
                <a href={`#/zaps/${zap.id}`} className="line-clamp-2 text-sm font-semibold after:absolute after:inset-0 after:rounded-lg sm:line-clamp-1">
                  {zap.name}
                </a>
                <p className="mt-0.5 truncate text-xs text-muted sm:hidden">{ago(zap.lastRun)}</p>
              </div>
              <p className="hidden w-44 shrink-0 text-[13px] text-muted sm:block">{zap.lastRun === null ? "Has not run yet" : `Last run ${ago(zap.lastRun).toLowerCase()}`}</p>
              <span className="relative z-10 flex items-center gap-2 sm:gap-4">
                <ZapSwitch zap={zap} />
                <ZapMenu zap={zap} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="start-template" className="mt-8">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="start-template" className="text-base font-semibold">
            Start from a template
          </h2>
          <a href="#/templates" className="text-sm font-semibold text-orange-hover hover:underline">
            See all templates
          </a>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {TEMPLATES.slice(0, 4).map((t) => (
            <TemplateCard key={t.id} template={t} />
          ))}
        </div>
      </section>
    </div>
  );
}
