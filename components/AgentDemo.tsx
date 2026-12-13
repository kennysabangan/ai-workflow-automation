"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icons } from "./icons";
import { JsonView } from "./JsonView";
import { MockPlanner } from "@/lib/agent/mock-planner";
import { runAgent, type AgentEvent, type AgentRun, type PausedState } from "@/lib/agent/runtime";
import type { BookingResult, CrmInput, EmailInput, QualificationInput, SlackInput } from "@/lib/agent/tools";
import { BUDGETS, CONFIDENCE_THRESHOLD, PRESETS, SERVICES, TIMELINES, type Lead, type Tier } from "@/lib/leads";

type CrmRow = CrmInput & { record_id: string; isNew?: boolean };

const SEED_ROWS: CrmRow[] = [
  { record_id: "LRK-4KQ2MA", name: "Mesa Verde HOA", email: "", company: "Mesa Verde HOA", stage: "Estimate requested", owner: "Marcus Lee", score: 88, deal_value: 41000, note: "" },
  { record_id: "LRK-7TB0WE", name: "Theo Brandt", email: "", company: null, stage: "Qualified", owner: "Priya Shah", score: 71, deal_value: 32000, note: "" },
  { record_id: "LRK-9ZN3CU", name: "Lina Okafor", email: "", company: null, stage: "Nurture", owner: "Automated", score: 22, deal_value: 300, note: "" },
];

const tierOf = (score: number): Tier => (score >= 75 ? "Hot" : score >= 50 ? "Warm" : "Nurture");
const TIER_STYLE: Record<Tier, string> = {
  Hot: "bg-rose-50 text-rose-700 ring-rose-200",
  Warm: "bg-amber-50 text-amber-800 ring-amber-200",
  Nurture: "bg-sky-50 text-sky-700 ring-sky-200",
};
const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function callAgent(body: { lead: Lead; resume?: { state: PausedState; decision: "approve" | "reject" } }): Promise<AgentRun> {
  try {
    const res = await fetch("/api/agent", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as AgentRun;
  } catch {
    // No server (e.g. static preview): run the same agent loop in the browser with the mock planner.
    return runAgent(body.lead, new MockPlanner(body.lead, body.resume?.state.planner), body.resume);
  }
}

export default function AgentDemo() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [lead, setLead] = useState<Lead>(PRESETS[0].lead);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [shown, setShown] = useState(0);
  const [active, setActive] = useState(false);
  const [run, setRun] = useState<AgentRun | null>(null);
  const [openKey, setOpenKey] = useState<number | null>(null);
  const [clock, setClock] = useState(0);
  const [rows, setRows] = useState<CrmRow[]>(SEED_ROWS);
  const [error, setError] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const token = useRef(0);

  useEffect(() => () => void (token.current += 1), []);

  // Reveal events one by one, each taking its reported latency (capped so the demo stays snappy).
  const reveal = async (all: AgentEvent[], from: number, base: number) => {
    const my = ++token.current;
    let t = base;
    for (let i = from; i < all.length; i++) {
      const ev = all[i];
      const wait = ev.ms ? Math.min(1500, Math.max(220, ev.ms)) : 140;
      const start = performance.now();
      setShown(i + 0.5);
      while (performance.now() - start < wait) {
        if (token.current !== my) return;
        setClock(t + ((performance.now() - start) / wait) * ev.ms);
        await sleep(40);
      }
      t += ev.ms;
      setClock(t);
      setShown(i + 1);
      if (ev.type === "tool") {
        setOpenKey(i);
        if (ev.name === "update_crm_record" && ev.status === "ok") {
          const out = ev.output as CrmRow;
          setRows((r) => [{ ...out, isNew: true }, ...r.filter((x) => x.record_id !== out.record_id)]);
        }
      }
    }
    setActive(false);
  };

  const start = async (input: Lead) => {
    if (!input.name.trim() || !/^\S+@\S+\.\S+$/.test(input.email.trim())) {
      setError("Please add a name and a valid email address.");
      return;
    }
    setError("");
    setActive(true);
    setEvents([]);
    setShown(0);
    setClock(0);
    setOpenKey(null);
    setRows((r) => r.map((x) => ({ ...x, isNew: false })));
    if (window.innerWidth < 1280) logRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    const result = await callAgent({ lead: input });
    setRun(result);
    setEvents(result.events);
    await reveal(result.events, 0, 0);
  };

  const decide = async (decision: "approve" | "reject") => {
    if (!run?.state) return;
    setActive(true);
    const result = await callAgent({ lead, resume: { state: run.state, decision } });
    const merged = [...events, ...result.events];
    setRun(result);
    setEvents(merged);
    await reveal(merged, events.length, clock);
  };

  const loadPreset = (i: number) => {
    setPresetIdx(i);
    setLead(PRESETS[i].lead);
  };
  const runNext = () => {
    const next = (presetIdx + 1) % PRESETS.length;
    loadPreset(next);
    start(PRESETS[next].lead);
  };
  const set = <K extends keyof Lead>(k: K, v: Lead[K]) => setLead((l) => ({ ...l, [k]: v }));

  const visible = events.slice(0, Math.ceil(shown));
  const settled = events.slice(0, Math.floor(shown));
  const out = useMemo(() => derive(settled), [settled]);
  const toolCalls = settled.filter((e) => e.type === "tool").length;
  const awaiting = run?.status === "awaiting_approval" && !active && Math.floor(shown) === events.length;
  const finished = run?.status === "completed" && !active && events.length > 0;
  const live = run?.mode === "live";
  const modelName = (settled.find((e) => e.type === "llm") as Extract<AgentEvent, { type: "llm" }> | undefined)?.model;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-12">
        {/* ---------- Incoming lead ---------- */}
        <form
          className="card self-start p-5 sm:p-6 xl:sticky xl:top-24 xl:col-span-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(lead);
          }}
        >
          <p className="eyebrow">1 · New lead arrives</p>
          <h3 className="mt-1 text-lg font-semibold text-slate-900">Website form → webhook</h3>
          <p className="mt-1 text-sm text-slate-600">Pick a sample lead or type your own. Submitting posts it to the agent.</p>

          <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Sample leads">
            {PRESETS.map((p, i) => (
              <button
                key={p.id}
                type="button"
                disabled={active}
                onClick={() => loadPreset(i)}
                className={`min-w-0 rounded-xl px-2.5 py-2 text-left ring-1 transition disabled:opacity-60 ${
                  presetIdx === i && lead === p.lead ? "bg-indigo-50 ring-indigo-300" : "bg-white ring-slate-200 hover:ring-slate-300"
                }`}
              >
                <span className="block text-[13px] font-semibold leading-tight text-slate-900">{p.label}</span>
                <span className="mt-0.5 block text-[11.5px] leading-snug text-slate-500">{p.hint}</span>
              </button>
            ))}
          </div>

          <fieldset disabled={active} className="mt-5 grid grid-cols-2 gap-3">
            <Field label="Full name" className="col-span-2 sm:col-span-1">
              <input className="input" value={lead.name} onChange={(e) => set("name", e.target.value)} required />
            </Field>
            <Field label="Company (optional)" className="col-span-2 sm:col-span-1">
              <input className="input" value={lead.company} onChange={(e) => set("company", e.target.value)} />
            </Field>
            <Field label="Email" className="col-span-2">
              <input className="input" type="email" value={lead.email} onChange={(e) => set("email", e.target.value)} required />
            </Field>
            <Field label="Phone" className="col-span-2 sm:col-span-1">
              <input className="input" value={lead.phone} onChange={(e) => set("phone", e.target.value)} />
            </Field>
            <Field label="ZIP code" className="col-span-2 sm:col-span-1">
              <input className="input" inputMode="numeric" maxLength={5} value={lead.zip} onChange={(e) => set("zip", e.target.value)} />
            </Field>
            <Field label="Service" className="col-span-2">
              <select className="input" value={lead.service} onChange={(e) => set("service", e.target.value as Lead["service"])}>
                {SERVICES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Budget" className="col-span-2 sm:col-span-1">
              <select className="input" value={lead.budget} onChange={(e) => set("budget", e.target.value as Lead["budget"])}>
                {BUDGETS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Timeline" className="col-span-2 sm:col-span-1">
              <select className="input" value={lead.timeline} onChange={(e) => set("timeline", e.target.value as Lead["timeline"])}>
                {TIMELINES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Message" className="col-span-2">
              <textarea rows={4} className="input min-h-24 resize-y" value={lead.message} onChange={(e) => set("message", e.target.value)} />
            </Field>
          </fieldset>

          {error && <p className="mt-3 text-sm font-medium text-rose-600">{error}</p>}

          <button type="submit" disabled={active} className="btn-primary mt-5 w-full">
            {active ? (
              <>
                <span className="size-2 animate-pulse rounded-full bg-white" /> Agent running…
              </>
            ) : (
              <>
                Send lead to agent <Icons.arrow className="size-4" />
              </>
            )}
          </button>
        </form>

        {/* ---------- Run log ---------- */}
        <section ref={logRef} className="card min-w-0 scroll-mt-24 p-5 sm:p-6 xl:col-span-8" aria-label="Agent run log">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow">2 · Live run log</p>
              <h3 className="mt-1 text-lg font-semibold text-slate-900">Agent timeline</h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${live ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-50 text-slate-600 ring-slate-200"}`}>
                {run ? (live ? `Live · ${modelName ?? "Claude"}` : "Mock mode · no API key") : "Idle"}
              </span>
              <span className="rounded-full bg-slate-900 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-white" aria-live="polite">
                {(clock / 1000).toFixed(2)}s · {toolCalls} tool calls
              </span>
            </div>
          </div>

          {visible.length === 0 ? (
            <div className="mt-6 grid place-items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center">
              <p className="font-medium text-slate-800">No run yet</p>
              <p className="mt-1 max-w-sm text-sm text-slate-500">Send a lead to watch the agent think, call tools and, when it isn&apos;t sure, ask a person.</p>
            </div>
          ) : (
            <ol className="mt-5">
              {visible.map((ev, i) => (
                <TimelineItem
                  key={i}
                  ev={ev}
                  pending={i >= Math.floor(shown)}
                  last={i === visible.length - 1 && !awaiting}
                  open={openKey === i}
                  onToggle={() => setOpenKey(openKey === i ? null : i)}
                />
              ))}
            </ol>
          )}

          {awaiting && (
            <div className="mt-4 rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200 sm:p-5">
              <p className="text-sm font-semibold text-amber-900">Human approval needed</p>
              <p className="mt-1 text-sm text-amber-900/80">
                The agent paused before contacting this lead. Nothing customer-facing is sent until you decide.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button type="button" onClick={() => decide("approve")} className="btn-primary py-2.5">
                  <Icons.check className="size-4" /> Approve &amp; continue
                </button>
                <button type="button" onClick={() => decide("reject")} className="btn-secondary py-2.5">
                  Reject · nurture only
                </button>
              </div>
            </div>
          )}

          {finished && (
            <div className="mt-5 flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-600">
                Completed in <span className="font-mono font-semibold tabular-nums text-slate-900">{(clock / 1000).toFixed(2)}s</span> with{" "}
                <span className="font-semibold text-slate-900">{toolCalls} tool calls</span>
                {live ? "." : " (simulated latency)."}
              </p>
              <button type="button" onClick={runNext} className="btn-secondary w-full py-2.5 sm:w-auto">
                <Icons.refresh className="size-4" /> Run again with another lead
              </button>
            </div>
          )}
        </section>
      </div>

      {/* ---------- What the tools did ---------- */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Qualification" tool="record_qualification" ready={!!out.q}>
          {out.q && <ScoreCard q={out.q} />}
        </Panel>
        <Panel title="CRM pipeline" tool="update_crm_record" ready className="lg:col-span-2">
          <CrmTable rows={rows} />
        </Panel>
        <Panel title="Follow-up email" tool="send_followup_email" ready={!!out.email}>
          {out.email && (
            <div className="text-sm">
              <dl className="space-y-1 border-b border-slate-200 pb-3 text-[13px]">
                <div className="flex gap-2">
                  <dt className="w-14 shrink-0 text-slate-500">To</dt>
                  <dd className="min-w-0 break-all text-slate-800">{out.email.input.to}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-14 shrink-0 text-slate-500">Subject</dt>
                  <dd className="min-w-0 font-medium text-slate-900">{out.email.input.subject}</dd>
                </div>
              </dl>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-700 [overflow-wrap:anywhere]">{out.email.input.body}</p>
              <p className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                <Icons.check className="size-3.5" /> {out.email.status === "sent" ? "Sent" : "Draft saved"}
              </p>
            </div>
          )}
        </Panel>
        <Panel title="Calendar slot" tool="book_calendar_slot" ready={!!out.booking} empty={out.done && !out.booking ? "No slot booked for this lead (nurture only)." : undefined}>
          {out.booking && (
            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-3">
                <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-indigo-600 text-center text-white">
                  <span className="text-[10px] font-semibold uppercase leading-none">{out.booking.slot_label.split(",")[0]}</span>
                  <span className="text-lg font-bold leading-none">{out.booking.slot_label.split(" ")[2]}</span>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{out.booking.slot_label}</p>
                  <p className="text-[13px] text-slate-500">{out.booking.event_type} · held</p>
                </div>
              </div>
              <p className="break-all rounded-lg bg-slate-50 p-3 font-mono text-[12px] text-indigo-700 ring-1 ring-slate-200">{out.booking.confirm_url}</p>
              <p className="text-[13px] text-slate-500">The slot is held until the lead confirms or picks another time.</p>
            </div>
          )}
        </Panel>
        <Panel title="Slack alert" tool="post_slack_alert" ready={!!out.slack} empty={out.done && !out.slack ? "No Slack alert for this run." : undefined}>
          {out.slack && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <p className="font-semibold text-slate-900">{out.slack.channel}</p>
              <div className="mt-3 flex gap-3">
                <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-600 text-xs font-bold text-white">AI</div>
                <div className="min-w-0">
                  <p className="text-[13px]">
                    <span className="font-semibold text-slate-900">Lead Agent</span>{" "}
                    <span className="rounded bg-slate-100 px-1 text-[10px] font-semibold uppercase text-slate-500">app</span>
                  </p>
                  <p className="mt-1 text-slate-800 [overflow-wrap:anywhere]">
                    {out.slack.mention && <span className="rounded bg-sky-50 px-1 text-sky-700">{out.slack.mention}</span>} {out.slack.text}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {["Open in CRM", "Call now"].map((b) => (
                      <span key={b} className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700">
                        {b}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function derive(events: AgentEvent[]) {
  const o: {
    q?: QualificationInput;
    email?: { input: EmailInput; status: string };
    booking?: BookingResult;
    slack?: SlackInput;
    done: boolean;
  } = { done: false };
  for (const e of events) {
    if (e.type === "done") o.done = true;
    if (e.type !== "tool" || e.status !== "ok") continue;
    if (e.name === "record_qualification") o.q = e.input as QualificationInput;
    if (e.name === "send_followup_email") o.email = { input: e.input as EmailInput, status: (e.output as { status: string }).status };
    if (e.name === "book_calendar_slot") o.booking = e.output as BookingResult;
    if (e.name === "post_slack_alert") o.slack = e.input as SlackInput;
  }
  return o;
}

const TOOL_ICON: Record<string, (p: { className?: string }) => React.ReactElement> = {
  record_qualification: Icons.qualify,
  update_crm_record: Icons.crm,
  book_calendar_slot: Icons.booking,
  send_followup_email: Icons.email,
  post_slack_alert: Icons.slack,
  request_human_review: Icons.user,
};

function toolSummary(ev: Extract<AgentEvent, { type: "tool" }>): string {
  const i = ev.input as Record<string, unknown>;
  const o = ev.output as Record<string, unknown>;
  if (ev.status !== "ok") return String(o?.error ?? "Failed");
  switch (ev.name) {
    case "record_qualification":
      return `Score ${i.score}/100 · ${i.tier} · confidence ${Number(i.confidence).toFixed(2)}`;
    case "update_crm_record":
      return `${o.record_id} → ${i.stage} · owner ${i.owner}`;
    case "book_calendar_slot":
      return `${i.event_type} held for ${o.slot_label}`;
    case "send_followup_email":
      return `${o.status === "sent" ? "Sent" : "Draft saved"} to ${i.to}: “${i.subject}”`;
    case "post_slack_alert":
      return `${i.channel}${i.mention ? ` · ${i.mention}` : ""}`;
    case "request_human_review":
      return `Paused for approval: ${i.reason}`;
    default:
      return "";
  }
}

function TimelineItem({
  ev,
  pending,
  last,
  open,
  onToggle,
}: {
  ev: AgentEvent;
  pending: boolean;
  last: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  let icon: React.ReactNode;
  let tone = "bg-white text-slate-500 ring-slate-200";
  let title: React.ReactNode;
  let body: React.ReactNode = null;

  switch (ev.type) {
    case "trigger":
      icon = <Icons.webhook className="size-4" />;
      title = "Webhook received";
      body = <p className="text-[13px] text-slate-600 [overflow-wrap:anywhere]">{ev.source} · {ev.payload.name}, {ev.payload.service}</p>;
      break;
    case "llm":
      icon = <Icons.sparkle className="size-4" />;
      tone = "bg-violet-50 text-violet-700 ring-violet-200";
      title = (
        <>
          LLM decision <span className="font-normal text-slate-500">· {ev.model}</span>
        </>
      );
      body = (
        <p className="text-[13px] leading-relaxed text-slate-700">
          {ev.text}
          {ev.calls.length > 0 && (
            <span className="mt-1.5 flex flex-wrap gap-1.5">
              {ev.calls.map((c, k) => (
                <code key={k} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11.5px] text-slate-700">
                  {c}()
                </code>
              ))}
            </span>
          )}
        </p>
      );
      break;
    case "tool": {
      const Icon = TOOL_ICON[ev.name] ?? Icons.crm;
      icon = <Icon className="size-4" />;
      tone =
        ev.status === "ok"
          ? ev.name === "request_human_review"
            ? "bg-amber-50 text-amber-700 ring-amber-200"
            : "bg-indigo-600 text-white ring-indigo-600"
          : "bg-rose-50 text-rose-700 ring-rose-200";
      title = (
        <>
          Tool call <code className="font-mono text-[13px] font-semibold text-indigo-700">{ev.name}</code>
        </>
      );
      body = (
        <>
          <p className={`text-[13px] [overflow-wrap:anywhere] ${ev.status === "ok" ? "text-slate-600" : "text-rose-700"}`}>{toolSummary(ev)}</p>
          {!pending && (
            <button type="button" onClick={onToggle} className="mt-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800" aria-expanded={open}>
              {open ? "Hide" : "Show"} input / output JSON
            </button>
          )}
          {open && !pending && (
            <div className="mt-2 grid gap-2 md:grid-cols-2">
              <div className="min-w-0 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Input</p>
                <JsonView value={ev.input} />
              </div>
              <div className="min-w-0 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Output</p>
                <JsonView value={ev.output} />
              </div>
            </div>
          )}
        </>
      );
      break;
    }
    case "approval_required":
      icon = <Icons.pause className="size-4" />;
      tone = "bg-amber-500 text-white ring-amber-500";
      title = `Paused · confidence ${ev.confidence.toFixed(2)} < ${CONFIDENCE_THRESHOLD}`;
      body = <p className="text-[13px] text-slate-600">If approved: {ev.suggested}</p>;
      break;
    case "human_decision":
      icon = <Icons.user className="size-4" />;
      tone = ev.decision === "approve" ? "bg-emerald-600 text-white ring-emerald-600" : "bg-slate-700 text-white ring-slate-700";
      title = `${ev.decision === "approve" ? "Approved" : "Rejected"} by ${ev.reviewer}`;
      body = <p className="text-[13px] text-slate-600">“{ev.note}”</p>;
      break;
    case "notice":
      icon = <Icons.sparkle className="size-4" />;
      title = "Notice";
      body = <p className="text-[13px] text-slate-600">{ev.text}</p>;
      break;
    case "done":
      icon = <Icons.check className="size-4" />;
      tone = "bg-emerald-600 text-white ring-emerald-600";
      title = "Run complete";
      body = <p className="text-[13px] text-slate-600">{ev.text}</p>;
      break;
  }

  return (
    <li className="relative flex gap-3 pb-4 last:pb-0 animate-[fadeUp_.35s_ease-out]">
      {!last && <span aria-hidden className="absolute left-[15px] top-9 bottom-1 w-px bg-slate-200" />}
      <span className={`relative grid size-8 shrink-0 place-items-center rounded-lg ring-1 ${pending ? "bg-white text-indigo-600 ring-indigo-300" : tone}`}>
        {pending && <span className="absolute inset-0 animate-ping rounded-lg ring-2 ring-indigo-300" />}
        {icon}
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="min-w-0 text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">{title}</p>
          <span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-500">{pending ? "running…" : ev.ms ? `${ev.ms}ms` : ""}</span>
        </div>
        <div className="mt-0.5">{body}</div>
      </div>
    </li>
  );
}

function Field({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}

function Panel({
  title,
  tool,
  ready,
  empty,
  className = "",
  children,
}: {
  title: string;
  tool: string;
  ready: boolean;
  empty?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`card min-w-0 p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        <code className="font-mono text-[11.5px] text-slate-500">{tool}()</code>
      </div>
      <div className="mt-4">
        {ready ? (
          <div className="animate-[fadeUp_.45s_ease-out]">{children}</div>
        ) : empty ? (
          <p className="text-sm text-slate-500">{empty}</p>
        ) : (
          <div className="space-y-2.5" aria-hidden>
            <div className="h-3 w-3/4 rounded bg-slate-100" />
            <div className="h-3 w-full rounded bg-slate-100" />
            <div className="h-3 w-5/6 rounded bg-slate-100" />
            <p className="pt-2 text-xs text-slate-400">Fills in when the agent calls this tool</p>
          </div>
        )}
      </div>
    </section>
  );
}

function ScoreCard({ q }: { q: QualificationInput }) {
  const deg = (q.score / 100) * 360;
  const low = q.confidence < CONFIDENCE_THRESHOLD;
  return (
    <div>
      <div className="flex items-center gap-4">
        <div className="grid size-20 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(#4f46e5 ${deg}deg, #e2e8f0 ${deg}deg)` }}>
          <div className="grid size-16 place-items-center rounded-full bg-white">
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">{q.score}</span>
          </div>
        </div>
        <div className="min-w-0">
          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${TIER_STYLE[q.tier]}`}>{q.tier} lead</span>
          <p className="mt-1.5 text-sm leading-snug text-slate-700">{q.summary}</p>
        </div>
      </div>
      <div className="mt-5">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-semibold uppercase tracking-wide text-slate-500">Confidence</span>
          <span className={`font-mono font-semibold tabular-nums ${low ? "text-amber-700" : "text-emerald-700"}`}>
            {q.confidence.toFixed(2)} {low ? "· needs review" : "· auto"}
          </span>
        </div>
        <div className="relative mt-1.5 h-2 rounded-full bg-slate-100">
          <div className={`h-full rounded-full ${low ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${q.confidence * 100}%` }} />
          <span aria-hidden className="absolute -top-1 h-4 w-0.5 rounded bg-slate-400" style={{ left: `${CONFIDENCE_THRESHOLD * 100}%` }} />
        </div>
      </div>
      <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-slate-500">Reasoning</p>
      <ul className="mt-2 divide-y divide-slate-100">
        {q.reasoning.map((x) => (
          <li key={x.signal} className="flex items-start justify-between gap-3 py-2 text-sm">
            <span className="min-w-0">
              <span className="block font-medium text-slate-800">{x.signal}</span>
              <span className="block text-[13px] text-slate-500">{x.note}</span>
            </span>
            <span className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${x.points < 0 ? "text-rose-600" : "text-emerald-700"}`}>
              {x.points > 0 ? "+" : ""}
              {x.points}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CrmTable({ rows }: { rows: CrmRow[] }) {
  const STAGE: Record<string, string> = {
    "Needs review": "text-amber-700",
    "Estimate requested": "text-slate-700",
    Qualified: "text-slate-700",
    Nurture: "text-slate-700",
  };
  return (
    <>
      <ul className="space-y-3 md:hidden">
        {rows.map((x) => (
          <li key={x.record_id} className={`rounded-xl p-3.5 ring-1 transition-colors duration-700 ${x.isNew ? "bg-indigo-50 ring-indigo-200" : "bg-white ring-slate-200"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{x.company || x.name}</p>
                <p className="font-mono text-[12px] text-slate-500">{x.record_id}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${TIER_STYLE[tierOf(x.score)]}`}>
                {x.score} · {tierOf(x.score)}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-slate-600">
              <span>{money(x.deal_value)}</span>
              <span className={STAGE[x.stage]}>{x.stage}</span>
              <span>{x.owner}</span>
            </div>
          </li>
        ))}
      </ul>
      <div className="hidden md:block">
        <table className="w-full table-fixed text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th className="w-[30%] pb-2 font-semibold">Contact</th>
              <th className="w-[14%] pb-2 font-semibold">Value</th>
              <th className="w-[21%] pb-2 font-semibold">Stage</th>
              <th className="w-[16%] pb-2 font-semibold">Owner</th>
              <th className="w-[19%] pb-2 text-right font-semibold">Score</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.record_id} className={`border-b border-slate-100 transition-colors duration-700 last:border-0 ${x.isNew ? "bg-indigo-50/70" : ""}`}>
                <td className="py-2.5 pr-3 align-top">
                  <p className="truncate font-medium text-slate-900">
                    {x.isNew && <span className="mr-1.5 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">New</span>}
                    {x.company || x.name}
                  </p>
                  <p className="truncate font-mono text-xs text-slate-500">{x.record_id}</p>
                </td>
                <td className="py-2.5 pr-3 align-top font-mono tabular-nums text-slate-700">{money(x.deal_value)}</td>
                <td className={`py-2.5 pr-3 align-top ${STAGE[x.stage]} ${x.stage === "Needs review" ? "font-semibold" : ""}`}>{x.stage}</td>
                <td className="py-2.5 pr-3 align-top text-slate-700">{x.owner}</td>
                <td className="py-2.5 text-right align-top">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${TIER_STYLE[tierOf(x.score)]}`}>
                    {x.score} · {tierOf(x.score)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
