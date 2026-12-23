"use client";

import { Blocks, History, House, LayoutTemplate, Mail, Menu as MenuIcon, Plus, X, Zap as ZapIcon } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { blankStep, decodeZap, isReady, newId } from "@/lib/zaps/engine";
import { SEED_RUNS, SEED_TOTALS, SEED_ZAPS } from "@/lib/zaps/seed";
import type { Step, Zap, ZapRun } from "@/lib/zaps/types";
import { EditorView } from "./editor/EditorView";
import { go, parseRoute, StoreContext, type Route, type Store } from "./store";
import { Drawer, EASE, Logo, Modal } from "./ui/ui";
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
    document.title = `${page} | FlowZap`;
  }, [page]);

  const startBlank = () => {
    setNavOpen(false);
    createZap("Untitled Zap", [blankStep(), blankStep()]);
  };

  return (
    <MotionConfig reducedMotion="user">
      <StoreContext.Provider value={store}>
        <div className="flex h-dvh overflow-hidden">
          <aside className="hidden w-60 shrink-0 border-r border-line bg-canvas lg:block">
            <LayoutGroup id="sidebar">
              <SideNav route={route} onCreate={startBlank} />
            </LayoutGroup>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            {!zap && (
              <header className="flex h-14 shrink-0 items-center gap-1 border-b border-line bg-surface pr-4 pl-1 sm:pr-8 sm:pl-5 lg:hidden">
                <NavButton onClick={() => setNavOpen(true)} />
                <HomeLink />
                <ContactLink className="ml-auto" />
              </header>
            )}
            <main className="relative min-h-0 flex-1">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={zap ? zap.id : route.view} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.1 }} className="absolute inset-0">
                  {zap ? (
                    <EditorView zap={zap} menuButton={<NavButton onClick={() => setNavOpen(true)} />} />
                  ) : (
                    <div className="h-full overflow-x-hidden overflow-y-auto">
                      {route.view === "home" && <HomeView onCreate={startBlank} />}
                      {(route.view === "zaps" || route.view === "share") && <ZapsView onCreate={startBlank} missing={route.view === "zaps" && Boolean(route.id)} />}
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
          <button type="button" onClick={() => setNavOpen(false)} aria-label="Close menu" className="btn-icon absolute top-1.5 right-2 z-10">
            <X className="size-4.5" />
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
              <motion.div key={toast.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={EASE} className="pointer-events-auto flex max-w-full items-center gap-3 rounded-lg border border-line-strong bg-surface px-4 py-3 text-sm font-medium shadow-pop">
                <span className="min-w-0 text-balance">{toast.text}</span>
                {toast.undo && (
                  <button
                    type="button"
                    className="-my-3 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center font-semibold text-orange-hover hover:underline"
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

function HomeLink({ onClick }: { onClick?: () => void }) {
  return (
    <a href="#/home" onClick={onClick} aria-label="FlowZap home" className="flex h-14 items-center gap-2.5 self-start rounded-md px-2 text-lg font-semibold">
      <Logo />
      FlowZap
    </a>
  );
}

function ContactLink({ className }: { className: string }) {
  return (
    <a href={`mailto:${EMAIL}`} title={EMAIL} className={`btn-outline ${className}`}>
      <Mail className="size-4" aria-hidden />
      Get in touch
    </a>
  );
}

function NavButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Open menu" className="btn-icon lg:hidden">
      <MenuIcon className="size-4.5" />
    </button>
  );
}

function SideNav({ route, onCreate, onNavigate }: { route: Route; onCreate: () => void; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col px-3 pb-4">
      <HomeLink onClick={onNavigate} />
      <button type="button" onClick={onCreate} className="btn-primary mt-2 w-full">
        <Plus className="size-4" aria-hidden />
        Create Zap
      </button>
      <nav aria-label="Main" className="mt-4 space-y-0.5">
        {NAV.map(({ view, label, icon: Icon }) => {
          const active = route.view === view || (route.view === "share" && view === "zaps");
          return (
            <a key={view} href={`#/${view}`} onClick={onNavigate} aria-current={active ? "page" : undefined} className={`relative flex h-9 touch:h-11 items-center gap-3 rounded-md px-2.5 text-sm transition-colors ${active ? "font-semibold text-ink" : "text-ink-80 hover:bg-line/60"}`}>
              {active && <motion.span layoutId="nav-active" transition={EASE} className="absolute inset-0 border border-line-strong bg-surface" style={{ borderRadius: 6 }} />}
              <Icon className="relative size-4.5" aria-hidden />
              <span className="relative">{label}</span>
            </a>
          );
        })}
      </nav>
      <div className="mt-auto border-t border-line pt-4 text-xs text-muted">
        <div className="mb-4 space-y-1 px-2">
          <a href="https://github.com/kennysabangan" target="_blank" rel="noreferrer" className="flex items-center font-medium text-ink hover:underline touch:min-h-11">
            Built by Kenneth Sabangan
          </a>
          <p>ScaleSolving LLC</p>
          <p>All data here is sample data.</p>
        </div>
        <ContactLink className="w-full" />
      </div>
    </div>
  );
}
