"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useDialog } from "./hooks";

/** One calm movement for everything that slides, fades or resizes. */
export const EASE = { duration: 0.2, ease: [0.2, 0, 0, 1] } as const;

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 28 28" width={size} height={size} aria-hidden className="shrink-0">
      <rect width="28" height="28" rx="6" fill="#D24304" />
      <path d="M15.8 5 7.5 15.6h5.3L11.6 23l8.9-10.9h-5.6z" fill="#fff" />
    </svg>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] ${on ? "bg-ok-dot" : "bg-faint"}`}
    >
      <motion.span initial={false} animate={{ x: on ? 18 : 2 }} transition={EASE} className="size-4 rounded-full bg-white" />
    </button>
  );
}

export function Spinner({ className = "size-4 text-orange" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={`animate-spin ${className}`} aria-hidden>
      <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="2.5" />
      <path d="M10 2a8 8 0 0 1 8 8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function DoneCheck({ size = 20 }: { size?: number }) {
  return (
    <motion.svg initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={EASE} viewBox="0 0 20 20" width={size} height={size} className="shrink-0" aria-hidden>
      <circle cx="10" cy="10" r="10" fill="#13A055" />
      <path d="m5.8 10.3 2.8 2.8 5.6-6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </motion.svg>
  );
}

export function StatusTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded bg-ok-wash px-2 py-0.5 text-xs font-medium whitespace-nowrap text-ok">
      <span className="size-1.5 rounded-full bg-ok-dot" />
      {children}
    </span>
  );
}

export function Label({ htmlFor, id, children }: { htmlFor?: string; id?: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} id={id} className="mb-1.5 block text-[13px] font-medium text-ink">
      {children}
    </label>
  );
}

export function Select({ label, value, options, onChange, hideLabel }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; hideLabel?: boolean }) {
  const id = useId();
  return (
    <div className="min-w-0">
      {!hideLabel && <Label htmlFor={id}>{label}</Label>}
      <div className="relative">
        <select id={id} aria-label={hideLabel ? label : undefined} value={value} onChange={(e) => onChange(e.target.value)} className="field appearance-none truncate pr-9">
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
      </div>
    </div>
  );
}

export function SearchBox({ value, onChange, label, autoFocus }: { value: string; onChange: (v: string) => void; label: string; autoFocus?: boolean }) {
  return (
    <div className="relative min-w-0 flex-1">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} aria-label={label} data-autofocus={autoFocus || undefined} className="field pl-9" />
    </div>
  );
}

export function Chips({ label, options, value, onChange }: { label: string; options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full shrink-0 flex-wrap gap-1.5 sm:gap-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`h-9 min-w-11 rounded-md border px-2.5 text-[13px] font-medium whitespace-nowrap tabular-nums touch:h-11 sm:px-3 transition-colors ${active ? "border-ink bg-soft text-ink" : "border-line-strong bg-surface text-muted hover:border-line-hover hover:text-ink"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** A clean "Name / Dana Whitlock" list. */
export function Records({ data }: { data: Record<string, string> }) {
  return (
    <dl className="divide-y divide-line rounded-lg border border-line bg-surface">
      {Object.entries(data).map(([k, v]) => (
        <div key={k} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 px-3.5 py-2.5">
          <dt className="text-[13px] font-medium text-muted">{k}</dt>
          <dd className="text-sm break-words whitespace-pre-wrap text-ink tabular-nums">{v || <span className="text-faint">Empty</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

export function TechnicalDetails({ value }: { value: unknown }) {
  return (
    <details className="group border-t border-line pt-3">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded text-[13px] font-medium text-muted hover:text-ink touch:min-h-11 [&::-webkit-details-marker]:hidden">
        <ChevronDown className="size-4 -rotate-90 transition-transform group-open:rotate-0" aria-hidden />
        Show technical details
      </summary>
      <pre className="mt-2 max-h-64 overflow-y-auto rounded-md border border-line bg-canvas p-3 font-mono text-xs break-words whitespace-pre-wrap text-ink-80">{JSON.stringify(value, null, 2)}</pre>
    </details>
  );
}

/* ---------- Menu: sits on top of everything so tables and panels never clip it ---------- */

export type MenuItem = { label: string; icon?: ReactNode; onSelect: () => void; danger?: boolean };

export function Menu({ label, items, trigger, className = "btn-icon" }: { label: string; items: MenuItem[]; trigger: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={button} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} title={label} onClick={() => setOpen((o) => !o)} className={className}>
        {trigger}
      </button>
      {open && <MenuList anchor={button} items={items} label={label} onClose={() => setOpen(false)} />}
    </>
  );
}

function MenuList({ anchor, items, label, onClose }: { anchor: React.RefObject<HTMLButtonElement | null>; items: MenuItem[]; label: string; onClose: () => void }) {
  const list = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useLayoutEffect(() => {
    const el = list.current;
    const btn = anchor.current;
    if (!el || !btn) return;
    const a = btn.getBoundingClientRect();
    const fitsBelow = a.bottom + 4 + el.offsetHeight < window.innerHeight - 8;
    el.style.top = `${Math.max(8, fitsBelow ? a.bottom + 4 : a.top - 4 - el.offsetHeight)}px`;
    el.style.left = `${Math.min(window.innerWidth - el.offsetWidth - 8, Math.max(8, a.right - el.offsetWidth))}px`;
    el.style.visibility = "visible";
    el.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true });

    const outside = (e: PointerEvent) => {
      if (!el.contains(e.target as Node) && !btn.contains(e.target as Node)) close.current();
    };
    const scroll = (e: Event) => {
      if (!el.contains(e.target as Node)) close.current();
    };
    const key = (e: KeyboardEvent) => {
      const all = [...el.querySelectorAll<HTMLElement>("[role=menuitem]")];
      const i = all.indexOf(document.activeElement as HTMLElement);
      if (e.key === "Escape" || e.key === "Tab") {
        close.current();
        btn.focus();
      } else if (e.key === "ArrowDown") all[(i + 1) % all.length]?.focus();
      else if (e.key === "ArrowUp") all[(i - 1 + all.length) % all.length]?.focus();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    const resize = () => close.current();
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", key, true);
    };
  }, [anchor]);

  return createPortal(
    <div ref={list} role="menu" aria-label={label} style={{ visibility: "hidden" }} className="fixed top-0 left-0 z-[70] max-h-72 w-52 overflow-y-auto rounded-lg border border-line-strong bg-surface p-1 shadow-pop">
      {items.map((it) => (
        <button
          key={it.label}
          type="button"
          role="menuitem"
          onClick={() => {
            anchor.current?.focus({ preventScroll: true });
            onClose();
            it.onSelect();
          }}
          className={`flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-sm touch:min-h-11 hover:bg-soft focus:bg-soft focus:outline-none ${it.danger ? "text-bad" : "text-ink"}`}
        >
          {it.icon}
          <span className="min-w-0 truncate">{it.label}</span>
        </button>
      ))}
    </div>,
    document.body,
  );
}

/* ---------- Overlays ---------- */

function Overlay({ onClose }: { onClose: () => void }) {
  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} className="absolute inset-0 bg-ink/30" />;
}

export function Modal({ open, ...rest }: { open: boolean; title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return <AnimatePresence>{open && <ModalBody key="modal" {...rest} />}</AnimatePresence>;
}

function ModalBody({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <Overlay onClose={onClose} />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }}
        transition={EASE}
        className={`relative flex max-h-[min(640px,100%)] w-full flex-col rounded-xl border border-line bg-surface shadow-pop outline-none ${wide ? "max-w-[640px]" : "max-w-[440px]"}`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line py-3 pr-3 pl-5 touch:py-1.5">
          <h2 className="min-w-0 truncate text-base font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="btn-icon">
            <X className="size-4.5" />
          </button>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

export function Drawer({ open, side, ...rest }: { open: boolean; side: "left" | "right"; label: string; width: number; onClose: () => void; children: ReactNode }) {
  return <AnimatePresence>{open && <DrawerBody key="drawer" side={side} {...rest} />}</AnimatePresence>;
}

function DrawerBody({ side, label, width, onClose, children }: { side: "left" | "right"; label: string; width: number; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  const off = side === "left" ? "-100%" : "100%";
  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <Overlay onClose={onClose} />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        initial={{ x: off }}
        animate={{ x: 0 }}
        exit={{ x: off }}
        transition={EASE}
        style={{ width }}
        className={`absolute inset-y-0 flex max-w-full flex-col bg-surface shadow-pop outline-none ${side === "left" ? "left-0" : "right-0"}`}
      >
        {children}
      </motion.div>
    </div>
  );
}
