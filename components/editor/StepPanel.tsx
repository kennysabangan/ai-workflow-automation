"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { getApp, getEvent } from "@/lib/zaps/apps";
import { dataBefore, defaultConfig, resolveConfig } from "@/lib/zaps/engine";
import type { Data, Field, Step } from "@/lib/zaps/types";
import { AppIcon } from "../ui/AppIcon";
import { DoneCheck, EASE, Label, Records, Select, Spinner, TechnicalDetails } from "../ui/ui";
import { TokenField } from "./TokenField";

const TABS = ["Setup", "Configure", "Test"] as const;
type Tab = (typeof TABS)[number];

export type PanelProps = {
  steps: Step[];
  index: number;
  onChange: (step: Step) => void;
  onChangeApp: () => void;
  onClose: () => void;
  /** Move to another step, or close when there is none. */
  onMove: (index: number) => void;
};

function PlainField({ field, value, onChange }: { field: Field; value: string; onChange: (v: string) => void }) {
  const id = useId();
  if (field.type === "select") return <Select label={field.label} value={value} onChange={onChange} options={(field.options ?? []).map((o) => ({ value: o, label: o }))} />;
  return (
    <div>
      <Label htmlFor={id}>{field.label}</Label>
      {field.type === "textarea" ? <textarea id={id} rows={3} value={value} onChange={(e) => onChange(e.target.value)} className="field block resize-y" /> : <input id={id} value={value} onChange={(e) => onChange(e.target.value)} className="field" />}
    </div>
  );
}

export function StepPanel({ steps, index, onChange, onChangeApp, onClose, onMove }: PanelProps) {
  const [tab, setTab] = useState<Tab>("Setup");
  const [test, setTest] = useState<"idle" | "busy" | "done">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const uid = useId();
  useEffect(() => () => clearTimeout(timer.current), []);

  const step = steps[index];
  const app = getApp(step.app);
  const event = getEvent(step.app, step.event);
  if (!app || !event) return null;

  const isTrigger = event.kind === "trigger";
  const data = dataBefore(steps, index);
  const available = Object.keys(data);
  const input = resolveConfig(step, event, data);
  const result = event.run(input);
  const sampleFields = event.fields.filter((f) => f.sample);
  const setupFields = event.fields.filter((f) => !f.sample);
  const byLabel = (fields: Field[]): Data => Object.fromEntries(fields.map((f) => [f.label, input[f.key]]));

  const setValue = (key: string, value: string) => {
    onChange({ ...step, config: { ...step.config, [key]: value } });
    clearTimeout(timer.current);
    setTest("idle");
  };
  const runTest = () => {
    setTest("busy");
    timer.current = setTimeout(() => setTest("done"), 700);
  };

  const at = TABS.indexOf(tab);
  const next = () => (at < 2 ? setTab(TABS[at + 1]) : onMove(index + 1));
  const back = () => (at > 0 ? setTab(TABS[at - 1]) : onMove(index - 1));

  const renderField = (f: Field) =>
    f.type === "tokens" || f.type === "tokens-long" ? (
      <TokenField key={`${step.id}-${event.id}-${f.key}`} label={f.label} value={step.config[f.key] ?? ""} tokens={available} multiline={f.type === "tokens-long"} onChange={(v) => setValue(f.key, v)} />
    ) : (
      <PlainField key={`${event.id}-${f.key}`} field={f} value={step.config[f.key] ?? ""} onChange={(v) => setValue(f.key, v)} />
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-surface">
      <div className="flex items-center gap-3 px-5 pt-4 pb-3">
        <AppIcon app={app.id} size={36} />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted">
            {index + 1}. {isTrigger ? "Trigger" : "Action"}
          </p>
          <h2 className="line-clamp-2 text-base leading-5 font-semibold" title={event.title}>
            {event.title}
          </h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close step" className="btn-icon -mr-1.5">
          <X className="size-4.5" />
        </button>
      </div>

      <div role="tablist" aria-label="Step settings" className="flex gap-6 border-b border-line px-5">
        {TABS.map((t, i) => (
          <button
            key={t}
            type="button"
            role="tab"
            id={`${uid}-${t}`}
            aria-selected={tab === t}
            aria-controls={`${uid}-panel`}
            tabIndex={tab === t ? 0 : -1}
            onClick={() => setTab(t)}
            onKeyDown={(e) => {
              const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!d) return;
              const to = TABS[(i + d + 3) % 3];
              setTab(to);
              document.getElementById(`${uid}-${to}`)?.focus();
            }}
            className={`relative h-10 min-w-11 text-sm touch:h-11 transition-colors ${tab === t ? "font-semibold text-ink" : "font-medium text-muted hover:text-ink"}`}
          >
            {t}
            {tab === t && <motion.span layoutId={`${uid}-underline`} transition={EASE} className="absolute inset-x-0 -bottom-px h-0.5 bg-orange" />}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-${tab}`} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 py-5">
        <div className="flex min-h-full flex-col gap-6">
          {tab === "Setup" && (
            <div className="space-y-5">
              <div>
                <p className="mb-1.5 text-[13px] font-medium">App</p>
                <div className="flex items-center gap-3 rounded-md border border-line-strong bg-canvas py-1.5 pr-1.5 pl-3">
                  <AppIcon app={app.id} size={24} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{app.name}</span>
                  <button type="button" onClick={onChangeApp} className="btn-outline h-8 px-3 text-[13px] touch:h-11">
                    Change
                  </button>
                </div>
              </div>
              <Select
                label="Event"
                value={event.id}
                options={app.events.filter((e) => e.kind === event.kind).map((e) => ({ value: e.id, label: e.label }))}
                onChange={(id) => {
                  setTest("idle");
                  onChange({ ...step, event: id, config: defaultConfig(getEvent(app.id, id)!, available) });
                }}
              />
              <p className="text-[13px] text-muted">{isTrigger ? "This is what starts your Zap." : "This is what your Zap does at this step."}</p>
            </div>
          )}

          {tab === "Configure" && (
            <div className="space-y-5">
              {setupFields.map(renderField)}
              {sampleFields.length > 0 && (
                <>
                  <div className="border-t border-line pt-5">
                    <h3 className="text-sm font-semibold">Sample {event.noun}</h3>
                    <p className="mt-0.5 text-[13px] text-muted">Change anything here, then test the Zap to see what happens.</p>
                  </div>
                  {sampleFields.map(renderField)}
                </>
              )}
            </div>
          )}

          {tab === "Test" && (
            <div className="space-y-4">
              <AnimatePresence mode="wait" initial={false}>
                {test === "done" ? (
                  <motion.div key="done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="space-y-4">
                    <div role="status" className="flex items-start gap-2.5 rounded-lg bg-ok-wash px-3.5 py-3 text-sm font-medium text-ok">
                      <DoneCheck />
                      <span className="min-w-0 text-balance break-words tabular-nums">{isTrigger ? `We found a sample ${event.noun}.` : result.sentence}</span>
                    </div>
                    <Records data={result.output} />
                    <button type="button" onClick={runTest} className="btn-outline w-full">
                      Test again
                    </button>
                  </motion.div>
                ) : (
                  <motion.div key="before" exit={{ opacity: 0, transition: { duration: 0.1 } }} className="space-y-4">
                    <p className="text-sm text-muted">{isTrigger ? `Here is the sample ${event.noun} this Zap will use.` : `Here is what we will use in ${app.name}.`}</p>
                    <Records data={byLabel(isTrigger ? sampleFields : event.fields)} />
                    <button type="button" onClick={runTest} disabled={test === "busy"} className="btn-outline w-full">
                      {test === "busy" && <Spinner />}
                      {test === "busy" ? "Testing" : "Test step"}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <div className="mt-auto">
            <TechnicalDetails value={{ input, output: result.output }} />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line bg-surface px-5 py-3">
        <button type="button" onClick={back} disabled={index === 0 && at === 0} className="btn-outline disabled:border-line disabled:bg-surface disabled:text-faint">
          Back
        </button>
        <button type="button" onClick={next} className="btn-primary">
          {at === 2 && index === steps.length - 1 ? "Finish" : "Continue"}
        </button>
      </div>
    </div>
  );
}
