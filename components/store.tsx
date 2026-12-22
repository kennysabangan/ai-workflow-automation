"use client";

import { createContext, useContext } from "react";
import type { Step, Zap, ZapRun } from "@/lib/zaps/types";

export type Store = {
  zaps: Zap[];
  runs: ZapRun[];
  totals: { tasks: number; minutes: number };
  updateZap: (id: string, change: Partial<Zap>) => void;
  toggleZap: (zap: Zap) => void;
  duplicateZap: (zap: Zap) => void;
  deleteZap: (zap: Zap) => void;
  /** Adds a new Zap, opens it and returns its id. */
  createZap: (name: string, steps: Step[]) => string;
  recordRun: (zap: Zap, run: ZapRun, minutes: number) => void;
  askRename: (zap: Zap) => void;
  notify: (text: string, undo?: () => void) => void;
};

export const StoreContext = createContext<Store | null>(null);

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside FlowZapApp");
  return store;
}

export type Route = { view: "home" | "zaps" | "runs" | "templates" | "apps" | "share"; id?: string };

const VIEWS = ["home", "zaps", "runs", "templates", "apps", "share"] as const;

export function parseRoute(hash: string): Route {
  const [view, id] = hash.replace(/^#\/?/, "").split("/");
  return { view: VIEWS.find((v) => v === view) ?? "home", id: id || undefined };
}

export const go = (path: string) => {
  window.location.hash = `/${path}`;
};

export function ago(minutes: number | null): string {
  if (minutes === null) return "Never";
  if (minutes < 1) return "Just now";
  const units: [number, string][] = [
    [43200, "month"],
    [10080, "week"],
    [1440, "day"],
    [60, "hour"],
    [1, "minute"],
  ];
  const [size, name] = units.find(([s]) => minutes >= s)!;
  const n = Math.floor(minutes / size);
  return `${n} ${name}${n === 1 ? "" : "s"} ago`;
}

export const appsOf = (zap: { steps: Step[] }) => zap.steps.map((s) => s.app);
