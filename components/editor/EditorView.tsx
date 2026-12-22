"use client";

import { Copy, MoreHorizontal, Pencil, Play, Plus, Power, RefreshCw, Share2, Trash2 } from "lucide-react";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { getApp, getEvent } from "@/lib/zaps/apps";
import { dataBefore, defaultConfig, encodeZap, isReady, minutesSaved, newId, runSteps } from "@/lib/zaps/engine";
import type { RunStep, Step, Zap } from "@/lib/zaps/types";
import { useStore } from "../store";
import { AppIcon } from "../ui/AppIcon";
import { useDialog, useIsDesktop } from "../ui/hooks";
import { DoneCheck, Menu, Modal, Spinner, SPRING, type MenuItem } from "../ui/ui";
import { ZapSwitch } from "../views/shared";
import { AppPicker, type PickerMode } from "./AppPicker";
import { StepPanel, type PanelProps } from "./StepPanel";

const STEP_MS = 700;
const SKIP_MS = 250;

type Run = { phase: "idle" } | { phase: "running" | "done"; active: number; results: RunStep[]; seconds: number; minutes: number; runId?: string };
/** Where the next picked app goes: a new step at `at`, or a new app for an existing step. */
type Picking = PickerMode & { at: number; replace: boolean };

export function EditorView({ zap, menuButton }: { zap: Zap; menuButton: ReactNode }) {
  const { updateZap, recordRun, notify } = useStore();
  const desktop = useIsDesktop();
  const [selected, setSelected] = useState<string | null>(null);
  const [picking, setPicking] = useState<Picking | null>(null);
  const [sharing, setSharing] = useState(false);
  const [run, setRun] = useState<Run>({ phase: "idle" });
  const token = useRef(0);

  useEffect(
    () => () => {
      token.current++; // stop a test that is still going when the editor closes
    },
    [],
  );

  const steps = zap.steps;
  const index = steps.findIndex((s) => s.id === selected);
  const busy = run.phase === "running";

  const setSteps = (next: Step[]) => {
    token.current++;
    setRun({ phase: "idle" });
    updateZap(zap.id, { steps: next, ...(next.every(isReady) ? {} : { on: false }) });
  };
  const replaceStep = (at: number, step: Step) => setSteps(steps.map((s, i) => (i === at ? step : s)));

  const openPicker = (at: number, replace: boolean) => {
    const kind = at === 0 ? "trigger" : "action";
    setPicking({ kind, at, replace, title: kind === "trigger" ? "Choose what starts your Zap" : replace ? "Choose an app" : "Add a step" });
  };

  const pick = (app: string, eventId: string) => {
    if (!picking) return;
    const { at, replace } = picking;
    const config = defaultConfig(getEvent(app, eventId)!, Object.keys(dataBefore(steps, at)));
    const step: Step = { id: replace ? steps[at].id : newId("step"), app, event: eventId, on: true, config };
    setSteps(replace ? steps.map((s, i) => (i === at ? step : s)) : [...steps.slice(0, at), step, ...steps.slice(at)]);
    setPicking(null);
    setSelected(step.id);
  };

  const openStep = (at: number) => {
    const step = steps[at];
    if (!step) return setSelected(null);
    if (isReady(step)) setSelected(step.id);
    else {
      setSelected(null);
      openPicker(at, true);
    }
  };

  const testZap = async () => {
    if (busy) return;
    const missing = steps.findIndex((s) => !isReady(s));
    if (missing >= 0) {
      notify(`Choose an app for step ${missing + 1} first.`);
      return openStep(missing);
    }
    if (!desktop) setSelected(null);
    const mine = ++token.current;
    const { results } = runSteps(steps);
    const minutes = minutesSaved(steps);
    let total = 0;
    for (let i = 0; i < steps.length; i++) {
      setRun({ phase: "running", active: i, results, seconds: 0, minutes });
      const wait = results[i].status === "skipped" ? SKIP_MS : STEP_MS;
      total += wait;
      await new Promise((r) => setTimeout(r, wait));
      if (token.current !== mine) return;
    }
    const runId = newId("run");
    setRun({ phase: "done", active: steps.length, results, seconds: Math.max(1, Math.floor(total / 1000)), minutes, runId });
    recordRun(zap, { id: runId, zapId: zap.id, zapName: zap.name, startedAt: Date.now(), steps: results }, minutes);
  };

  const menuFor = (at: number): MenuItem[] => {
    const step = steps[at];
    const icon = "size-4 shrink-0";
    const change: MenuItem = { label: at === 0 ? "Change trigger" : "Change app", icon: <RefreshCw className={icon} />, onSelect: () => openPicker(at, true) };
    if (at === 0) return [change];
    return [
      ...(isReady(step) ? [{ label: step.on ? "Turn off step" : "Turn on step", icon: <Power className={icon} />, onSelect: () => replaceStep(at, { ...step, on: !step.on }) }] : []),
      change,
      { label: "Duplicate step", icon: <Copy className={icon} />, onSelect: () => setSteps([...steps.slice(0, at + 1), { ...step, id: newId("step"), config: { ...step.config } }, ...steps.slice(at + 1)]) },
      {
        label: "Delete step",
        icon: <Trash2 className={icon} />,
        danger: true,
        onSelect: () => {
          if (selected === step.id) setSelected(null);
          setSteps(steps.filter((_, i) => i !== at));
        },
      },
    ];
  };

  const testButton = (
    <button type="button" onClick={testZap} disabled={busy} aria-busy={busy} className="btn-primary min-w-[108px]">
      {busy ? <Spinner className="size-4 text-white" /> : <Play className="size-3.5 fill-current" aria-hidden />}
      {busy ? "Testing" : "Test Zap"}
    </button>
  );
  const shareButton = (
    <button type="button" onClick={() => setSharing(true)} className="btn-outline">
      <Share2 className="size-4" aria-hidden />
      Share
    </button>
  );

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface px-3 sm:px-5">
        {menuButton}
        <nav aria-label="Breadcrumb" className="hidden shrink-0 text-sm text-muted sm:block">
          <a href="#/zaps" className="rounded hover:text-ink hover:underline">
            Zaps
          </a>
          <span className="ml-2 text-faint">/</span>
        </nav>
        <ZapTitle key={zap.name} name={zap.name} onSave={(name) => updateZap(zap.id, { name })} />
        <div className="ml-auto flex shrink-0 items-center gap-3">
          <div className="hidden items-center gap-3 sm:flex">
            <ZapSwitch zap={zap} />
            {shareButton}
          </div>
          {testButton}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <div className="dot-grid min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
          <div className="mx-auto w-full max-w-[552px] px-4 pt-4 pb-16">
            <div className="mb-4 flex items-center justify-between sm:hidden">
              <span className="flex items-center gap-2">
                <ZapSwitch zap={zap} />
                <span className="text-[13px] font-medium text-muted">{zap.on ? "Zap is on" : "Zap is off"}</span>
              </span>
              {shareButton}
            </div>
            <p className="mb-3 text-center text-[13px] text-muted"><span className="sm:hidden">Tap a step to change it.</span>
              <span className="hidden sm:inline">Click a step to change it, or press Test Zap to watch it run.</span>
            </p>
            <ol aria-label="Steps in this Zap">
              {steps.map((step, i) => {
                const filled = run.phase !== "idle" && i <= run.active;
                const result = run.phase !== "idle" && i < run.active ? run.results[i] : undefined;
                return (
                  <motion.li key={step.id} layout="position" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: i * 0.06, layout: SPRING }}>
                    {i > 0 && <Connector filled={filled} onAdd={() => openPicker(i, false)} label={`Add a step before step ${i + 1}`} disabled={busy} />}
                    <StepCard step={step} index={i} selected={step.id === selected} running={busy && run.active === i} result={result} menu={busy ? [] : menuFor(i)} onOpen={() => openStep(i)} />
                  </motion.li>
                );
              })}
            </ol>
            <AnimatePresence mode="wait" initial={false}>
              {run.phase === "done" ? (
                <motion.div key="done" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={SPRING} className="scroll-mb-6">
                  <div className="mx-auto h-5 w-0.5 bg-ok-dot" />
                  <ScrollIntoView />
                  <div role="status" className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                    <span className="flex min-w-0 flex-1 items-start gap-3">
                      <DoneCheck size={24} />
                      <span className="min-w-0 text-sm">
                        <strong className="block text-[15px] font-semibold">Done! This Zap ran in {run.seconds === 1 ? "1 second" : `${run.seconds} seconds`}</strong>
                        <span className="block text-[13px] text-balance text-muted">{run.minutes ? `and saved about ${run.minutes} ${run.minutes === 1 ? "minute" : "minutes"} of manual work.` : "but every action was turned off."}</span>
                      </span>
                    </span>
                    <span className="flex items-center gap-2 max-sm:*:flex-1">
                      <a href={`#/runs/${run.runId}`} className="btn px-1.5 text-muted hover:text-ink">
                        See details
                      </a>
                      <button type="button" onClick={testZap} className="btn-outline">
                        Run again
                      </button>
                    </span>
                  </div>
                </motion.div>
              ) : (
                <motion.div key="add" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} className="flex flex-col items-center">
                  <span className="h-5 w-0.5 bg-line-hover" />
                  <button type="button" onClick={() => openPicker(steps.length, false)} disabled={busy} className="btn-outline h-8 gap-1.5 bg-surface px-3 text-[13px] font-medium disabled:text-faint">
                    <Plus className="size-3.5" aria-hidden />
                    Add a step
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <PanelHost
          desktop={desktop}
          open={index >= 0 && isReady(steps[index])}
          steps={steps}
          index={index}
          onChange={(s) => replaceStep(index, s)}
          onChangeApp={() => openPicker(index, true)}
          onClose={() => setSelected(null)}
          onMove={openStep}
        />
      </div>

      <AppPicker mode={picking} onClose={() => setPicking(null)} onPick={pick} />
      <Modal open={sharing} title="Share this Zap" onClose={() => setSharing(false)}>
        <ShareBody zap={zap} />
      </Modal>
    </div>
  );
}

/** Brings the summary card into view once it appears. */
function ScrollIntoView() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => ref.current?.parentElement?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    return () => cancelAnimationFrame(id);
  }, []);
  return <span ref={ref} hidden />;
}

function ZapTitle({ name, onSave }: { name: string; onSave: (name: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const save = () => {
    const next = draft?.trim();
    setDraft(null);
    if (next && next !== name) onSave(next);
  };
  if (draft === null) {
    return (
      <h1 className="min-w-0">
        <button type="button" onClick={() => setDraft(name)} title={`${name}. Click to rename.`} className="group flex h-9 max-w-full items-center gap-2 rounded-md px-2 hover:bg-soft">
          <span className="truncate text-sm font-semibold">{name}</span>
          <Pencil className="hidden size-3.5 shrink-0 text-faint group-hover:text-ink sm:block" aria-hidden />
        </button>
      </h1>
    );
  }
  return (
    <input
      autoFocus
      aria-label="Zap name"
      value={draft}
      maxLength={120}
      onChange={(e) => setDraft(e.target.value)}
      onFocus={(e) => e.target.select()}
      onBlur={save}
      onKeyDown={(e) => {
        if (e.key === "Enter") save();
        if (e.key === "Escape") setDraft(null);
      }}
      className="field h-9 max-w-sm min-w-0 px-2 font-semibold"
    />
  );
}

function Connector({ filled, onAdd, label, disabled }: { filled: boolean; onAdd: () => void; label: string; disabled: boolean }) {
  return (
    <div className="relative flex h-20 items-center justify-center">
      <span className="absolute inset-y-0 left-1/2 -ml-px w-0.5 bg-line-hover" />
      <motion.span initial={false} animate={{ scaleY: filled ? 1 : 0 }} transition={{ duration: filled ? 0.35 : 0, ease: "easeOut" }} style={{ originY: 0 }} className="absolute inset-y-0 left-1/2 -ml-px w-0.5 bg-orange" />
      <button
        type="button"
        onClick={onAdd}
        disabled={disabled}
        aria-label={label}
        title="Add a step"
        className={`relative inline-flex size-6 items-center justify-center rounded-full border bg-surface transition-colors before:absolute before:-inset-2.5 before:rounded-full before:content-[''] ${filled ? "border-orange text-orange" : "border-line-hover text-muted"} hover:border-orange hover:text-orange`}
      >
        <Plus className="size-3.5" strokeWidth={2.25} />
      </button>
    </div>
  );
}

function StepCard({ step, index, selected, running, result, menu, onOpen }: { step: Step; index: number; selected: boolean; running: boolean; result?: RunStep; menu: MenuItem[]; onOpen: () => void }) {
  const still = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const ready = isReady(step);
  const kind = index === 0 ? "Trigger" : "Action";
  const title = ready ? getEvent(step.app, step.event)!.title : index === 0 ? "Choose what starts your Zap" : "Choose what happens next";
  const done = result?.status === "done";

  useEffect(() => {
    if (running) ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [running]);

  return (
    <div
      ref={ref}
      className={`group relative flex h-[78px] items-center gap-2.5 rounded-lg border bg-surface px-3 sm:gap-3 sm:px-4 shadow-card transition-[border-color,box-shadow,opacity] duration-200 ${
        selected || running ? "border-orange ring-1 ring-orange" : ready ? "border-line hover:border-line-hover" : "border-dashed border-line-hover hover:border-orange"
      } ${step.on ? "" : "opacity-50"}`}
    >
      {running && !still && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -inset-px rounded-lg"
          initial={{ boxShadow: "0 0 0 0 rgba(255,79,0,.35)" }}
          animate={{ boxShadow: "0 0 0 6px rgba(255,79,0,0)" }}
          transition={{ duration: 0.35, repeat: 1, ease: "easeOut" }}
        />
      )}
      <AppIcon app={step.app} />
      <div className="min-w-0 flex-1">
        <p className="text-xs leading-4 text-faint">
          {index + 1}. {kind}
        </p>
        <button type="button" onClick={onOpen} aria-label={`${index + 1}. ${kind}: ${title}`} aria-pressed={selected} className="block w-full truncate text-left text-sm leading-5 sm:text-[15px] font-semibold after:absolute after:inset-0 after:rounded-lg after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-orange" title={title}>
          {title}
        </button>
        <AnimatePresence initial={false}>
          {(result || !step.on) && (
            <motion.p
              key={result ? "result" : "off"}
              initial={{ opacity: 0, height: 0, y: -4 }}
              animate={{ opacity: 1, height: 18, y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className={`truncate text-[13px] leading-[18px] ${done ? "font-medium text-ok" : "text-muted"}`}
              title={result?.line}
            >
              {result ? (done ? `✓ ${result.line}` : result.line) : "Turned off"}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      {/* On a phone the menu sits in the corner so the title keeps the full width. */}
      <span className="z-10 flex size-8 shrink-0 transition-opacity max-sm:absolute max-sm:top-0.5 max-sm:right-0.5 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-within:opacity-100 pointer-fine:has-[[aria-expanded=true]]:opacity-100">
        {menu.length > 0 && <Menu label={`Options for step ${index + 1}`} trigger={<MoreHorizontal className="size-4.5" />} items={menu} />}
      </span>
      <span className="flex w-5 shrink-0 items-center justify-center max-sm:pt-5">
        {running ? <Spinner className="size-5 text-orange" /> : done ? <DoneCheck /> : null}
        {running && <span className="sr-only">Running</span>}
      </span>
    </div>
  );
}

/** Side panel on desktop, bottom sheet on smaller screens. */
function PanelHost({ desktop, open, ...panel }: PanelProps & { desktop: boolean; open: boolean }) {
  if (!desktop) return <AnimatePresence>{open && <Sheet key="sheet" {...panel} />}</AnimatePresence>;
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside key="panel" initial={{ width: 0 }} animate={{ width: 440 }} exit={{ width: 0 }} transition={{ duration: 0.25, ease: "easeOut" }} className="shrink-0 overflow-hidden border-l border-line bg-surface">
          <DesktopPanel {...panel} />
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function DesktopPanel(props: PanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, props.onClose, false);
  return (
    <motion.div ref={ref} tabIndex={-1} aria-label="Step settings" role="region" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.25, ease: "easeOut" }} className="flex h-full w-[439px] flex-col outline-none">
      <StepPanel key={props.steps[props.index].id} {...props} />
    </motion.div>
  );
}

function Sheet(props: PanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  useDialog(ref, props.onClose);
  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={props.onClose} className="absolute inset-0 bg-ink/30" />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Step settings"
        tabIndex={-1}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 360, damping: 36 }}
        drag="y"
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 110 || info.velocity.y > 500) props.onClose();
        }}
        className="absolute inset-x-0 bottom-0 flex h-[86dvh] flex-col overflow-hidden rounded-t-xl bg-surface shadow-pop outline-none"
      >
        <div onPointerDown={(e) => drag.start(e)} className="flex h-6 shrink-0 cursor-grab touch-none items-center justify-center" aria-hidden>
          <span className="h-1 w-10 rounded-full bg-line-hover" />
        </div>
        <StepPanel key={props.steps[props.index].id} {...props} />
      </motion.div>
    </div>
  );
}

function ShareBody({ zap }: { zap: Zap }) {
  const [link] = useState(() => `${window.location.origin}${window.location.pathname}#/share/${encodeZap(zap)}`);
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const copy = async () => {
    input.current?.select();
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(document.execCommand("copy"));
    }
  };
  return (
    <div className="space-y-4 p-5">
      <p className="text-sm text-muted">Anyone with this link gets their own copy to try. Your Zap stays the same.</p>
      <div className="flex flex-wrap items-center gap-1.5">
        {zap.steps.map((s) => (
          <span key={s.id} className="inline-flex items-center gap-1.5 text-[13px] font-medium">
            <AppIcon app={s.app} size={24} />
            {getApp(s.app)?.name ?? "Not chosen yet"}
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input ref={input} readOnly value={link} aria-label="Share link" onFocus={(e) => e.target.select()} className="field min-w-0 flex-1 truncate" />
        <button type="button" data-autofocus onClick={copy} className="btn-primary min-w-[104px]">
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
    </div>
  );
}
