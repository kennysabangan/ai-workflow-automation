"use client";

import { Blocks, History, House, LayoutTemplate, Mail, Menu as MenuIcon, Plus, X, Zap as ZapIcon } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { blankStep, decodeZap, isReady, newId } from "@/lib/zaps/engine";
import { SEED_RUNS, SEED_TOTALS, SEED_ZAPS } from "@/lib/zaps/seed";
import type { Step, Zap, ZapRun } from "@/lib/zaps/types";
import { EditorView } from "./editor/EditorView";
import { go, parseRoute, StoreContext, type Route, type Store } from "./store";
import { Drawer, Logo, Modal, SPRING } from "./ui/ui";
import { AppsView } from "./views/AppsView";
import { HomeView } from "./views/HomeView";
import { RunsView } from "./views/RunsView";
import { TemplatesView } from "./views/TemplatesView";
import { ZapsView } from "./views/ZapsView";

const NAV = [
  { view: "home", label: "Home", icon: House },
  { view: "zaps", label: "Zaps", icon: ZapIcon },
  { view: "runs", label: "Zap runs", icon: History },
  { view: "templates", label: "Templates", icon: LayoutTemplate },
  { view: "apps", label: "Apps", icon: Blocks },
] as const;

const EMAIL = "hello@scalesolving.com";

const subscribeHash = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};

export function FlowZapApp() {
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    () => "",
  );
  const route = useMemo(() => parseRoute(hash), [hash]);

  const [zaps, setZaps] = useState<Zap[]>(SEED_ZAPS);
  const [runs, setRuns] = useState<ZapRun[]>(SEED_RUNS);
  const [totals, setTotals] = useState(SEED_TOTALS);
  const [renaming, setRenaming] = useState<Zap | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [toast, setToast] = useState<{ id: string; text: string; undo?: () => void } | null>(null);

  const notify = useCallback((text: string, undo?: () => void) => setToast({ id: newId("toast"), text, undo }), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.undo ? 6000 : 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const createZap = useCallback((name: string, steps: Step[]) => {
    const id = newId("zap");
    setZaps((all) => {
      let unique = name;
      for (let n = 2; all.some((z) => z.name === unique); n++) unique = `${name} (${n})`;
      return [{ id, name: unique, on: false, runs: 0, lastRun: null, steps: steps.map((s) => ({ ...s, id: newId("step"), config: { ...s.config } })) }, ...all];
    });
    go(`zaps/${id}`);
    return id;
  }, []);

  const store = useMemo<Store>(() => {
    const updateZap = (id: string, change: Partial<Zap>) => setZaps((all) => all.map((z) => (z.id === id ? { ...z, ...change } : z)));
    return {
      zaps,
      runs,
      totals,
      notify,
      createZap,
      updateZap,
      askRename: setRenaming,
      toggleZap: (zap) => {
        if (!zap.on && !zap.steps.every(isReady)) return notify("Choose an app for every step before you turn this Zap on.");
        updateZap(zap.id, { on: !zap.on });
        notify(zap.on ? "Your Zap is off." : "Your Zap is on.");
      },
      duplicateZap: (zap) => {
        const copy: Zap = { ...zap, id: newId("zap"), name: `${zap.name} (copy)`, on: false, runs: 0, lastRun: null, steps: zap.steps.map((s) => ({ ...s, id: newId("step"), config: { ...s.config } })) };
        setZaps((all) => all.flatMap((z) => (z.id === zap.id ? [z, copy] : [z])));
        notify("Zap duplicated. The copy is off for now.");
      },
      deleteZap: (zap) => {
        const at = zaps.findIndex((z) => z.id === zap.id);
        setZaps((all) => all.filter((z) => z.id !== zap.id));
        notify("Zap deleted.", () => setZaps((all) => [...all.slice(0, at), zap, ...all.slice(at)]));
      },
      recordRun: (zap, run, minutes) => {
        setRuns((all) => [run, ...all]);
        setZaps((all) => all.map((z) => (z.id === zap.id ? { ...z, runs: z.runs + 1, lastRun: 0 } : z)));
        setTotals((t) => ({ tasks: t.tasks + run.steps.slice(1).filter((s) => s.status === "done").length, minutes: t.minutes + minutes }));
      },
    };
  }, [zaps, runs, totals, notify, createZap]);

  // Someone opened a share link: add their own copy, then show it.
  const opened = useRef<string | null>(null);
  useEffect(() => {
    const open = () => {
      const r = parseRoute(window.location.hash);
      if (r.view !== "share" || opened.current === window.location.hash) return;
      opened.current = window.location.hash;
      const shared = decodeZap(r.id ?? "");
      if (shared) {
        createZap(shared.name, shared.steps);
        notify("This is your own copy. Change anything you like.");
      } else {
        go("zaps");
        notify("That share link did not work. Ask for a new one.");
      }
    };
    const first = setTimeout(open);
    window.addEventListener("hashchange", open);
    return () => {
      clearTimeout(first);
      window.removeEventListener("hashchange", open);
    };
  }, [createZap, notify]);

  const zap = route.view === "zaps" && route.id ? zaps.find((z) => z.id === route.id) : undefined;
  const page = zap ? zap.name : (NAV.find((n) => n.view === route.view)?.label ?? "Zaps");
  useEffect(() => {
    document.title = `${page} · FlowZap`;
  }, [page]);

  const startBlank = () => {
    setNavOpen(false);
    createZap("Untitled Zap", [blankStep(), blankStep()]);
  };

  return (
    <MotionConfig reducedMotion="user">
      <StoreContext.Provider value={store}>
        <div className="flex h-dvh overflow-hidden">
          <aside className="hidden w-60 shrink-0 border-r border-line bg-surface lg:block">
            <LayoutGroup id="sidebar">
              <SideNav route={route} onCreate={startBlank} />
            </LayoutGroup>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            {!zap && (
              <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface px-3 sm:px-5">
                <NavButton onClick={() => setNavOpen(true)} />
                <p className="min-w-0 flex-1 truncate text-sm font-semibold">{page}</p>
                <a href={`mailto:${EMAIL}`} className="btn-outline">
                  <Mail className="size-4" aria-hidden />
                  Contact Kenneth
                </a>
              </header>
            )}
            <main className="relative min-h-0 flex-1">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={zap ? zap.id : route.view} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.1 }} className="absolute inset-0">
                  {zap ? (
                    <EditorView zap={zap} menuButton={<NavButton onClick={() => setNavOpen(true)} />} />
                  ) : (
                    <div className="h-full overflow-x-hidden overflow-y-auto">
                      {route.view === "home" && <HomeView />}
                      {(route.view === "zaps" || route.view === "share") && <ZapsView onCreate={startBlank} />}
                      {route.view === "runs" && <RunsView openId={route.id} />}
                      {route.view === "templates" && <TemplatesView />}
                      {route.view === "apps" && <AppsView />}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>

        <Drawer open={navOpen} side="left" label="Menu" width={272} onClose={() => setNavOpen(false)}>
          <button type="button" onClick={() => setNavOpen(false)} aria-label="Close menu" className="btn-icon absolute top-3 right-3">
            <X className="size-5" />
          </button>
          <LayoutGroup id="drawer">
            <SideNav route={route} onCreate={startBlank} onNavigate={() => setNavOpen(false)} />
          </LayoutGroup>
        </Drawer>

        <Modal open={Boolean(renaming)} title="Rename Zap" onClose={() => setRenaming(null)}>
          <form
            className="space-y-4 p-5"
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(new FormData(e.currentTarget).get("name")).trim();
              if (renaming && name) store.updateZap(renaming.id, { name });
              setRenaming(null);
            }}
          >
            <input name="name" aria-label="Zap name" defaultValue={renaming?.name} maxLength={120} required data-autofocus className="field" onFocus={(e) => e.target.select()} />
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-outline" onClick={() => setRenaming(null)}>
                Cancel
              </button>
              <button className="btn-primary">Save name</button>
            </div>
          </form>
        </Modal>

        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[80] flex justify-center px-4">
          <AnimatePresence mode="wait">
            {toast && (
              <motion.div key={toast.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={SPRING} className="pointer-events-auto flex max-w-full items-center gap-3 rounded-lg border border-line-strong bg-surface px-4 py-3 text-sm font-medium shadow-pop">
                <span className="min-w-0">{toast.text}</span>
                {toast.undo && (
                  <button
                    type="button"
                    className="shrink-0 font-semibold text-orange-hover hover:underline"
                    onClick={() => {
                      toast.undo?.();
                      setToast(null);
                    }}
                  >
                    Undo
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </StoreContext.Provider>
    </MotionConfig>
  );
}

function NavButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Open menu" className="btn-icon lg:hidden">
      <MenuIcon className="size-5" />
    </button>
  );
}

function SideNav({ route, onCreate, onNavigate }: { route: Route; onCreate: () => void; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col px-3 pb-4">
      <a href="#/home" onClick={onNavigate} className="flex h-14 items-center gap-2.5 self-start rounded-md px-2 text-lg font-semibold">
        <Logo />
        FlowZap
      </a>
      <button type="button" onClick={onCreate} className="btn-primary mt-2 w-full">
        <Plus className="size-4" strokeWidth={2.5} aria-hidden />
        Create
      </button>
      <nav aria-label="Main" className="mt-4 space-y-0.5">
        {NAV.map(({ view, label, icon: Icon }) => {
          const active = route.view === view || (route.view === "share" && view === "zaps");
          return (
            <a key={view} href={`#/${view}`} onClick={onNavigate} aria-current={active ? "page" : undefined} className={`relative flex h-9 items-center gap-3 rounded-md px-2.5 text-sm transition-colors ${active ? "font-semibold text-ink" : "text-ink-80 hover:bg-row"}`}>
              {active && <motion.span layoutId="nav-active" transition={{ type: "spring", stiffness: 420, damping: 36 }} className="absolute inset-0 bg-soft" style={{ borderRadius: 6 }} />}
              <Icon className="relative size-4.5" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
              <span className="relative">{label}</span>
            </a>
          );
        })}
      </nav>
      <div className="mt-auto space-y-1 border-t border-line px-2 pt-4 text-xs text-muted">
        <p>
          <a href="https://github.com/kennysabangan" target="_blank" rel="noreferrer" className="font-medium text-ink hover:underline">
            Built by Kenneth Sabangan
          </a>
        </p>
        <p>ScaleSolving LLC</p>
        <p>
          <a href={`mailto:${EMAIL}`} className="hover:text-ink hover:underline">
            {EMAIL}
          </a>
        </p>
        <p className="pt-1">Demo with sample data</p>
      </div>
    </div>
  );
}
