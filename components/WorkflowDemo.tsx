"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icons } from "./icons";
import { JsonView } from "./JsonView";
import {
  BUDGETS,
  BUSINESS,
  PRESETS,
  SERVICES,
  TIMELINES,
  bookingLink,
  draftEmail,
  enrich,
  qualifyDeterministic,
  routeToCrm,
  slackMessage,
  type Lead,
  type Qualification,
  type Tier,
} from "@/lib/workflow";

type StepId = "capture" | "qualify" | "enrich" | "crm" | "email" | "slack" | "booking";
type StepState = "idle" | "running" | "done";

const STEPS: { id: StepId; title: string; tool: string; latency: number; desc: string }[] = [
  { id: "capture", title: "Capture lead", tool: "Webhook trigger", latency: 350, desc: "Form submission is received, validated and normalized." },
  { id: "qualify", title: "AI qualification", tool: "Claude / OpenAI", latency: 1500, desc: "The lead is scored 1–99 with a plain-English reason for every point." },
  { id: "enrich", title: "Enrichment", tool: "Data enrichment API", latency: 700, desc: "Company, segment, service-area and deal value are looked up." },
  { id: "crm", title: "Route to CRM", tool: "HubSpot / GoHighLevel", latency: 550, desc: "Contact + deal are created and assigned to the right owner." },
  { id: "email", title: "Draft follow-up", tool: "LLM + Gmail", latency: 1200, desc: "A personalized reply is written for this lead's tier." },
  { id: "slack", title: "Notify the team", tool: "Slack", latency: 400, desc: "The right channel and person are pinged with context." },
  { id: "booking", title: "Send booking link", tool: "Calendly + Twilio SMS", latency: 500, desc: "A matching booking link goes out by email and SMS." },
];

type StepRecord = { state: StepState; ms: number; input: unknown; output: unknown };
const emptySteps = (): Record<StepId, StepRecord> =>
  Object.fromEntries(STEPS.map((s) => [s.id, { state: "idle", ms: 0, input: null, output: null }])) as Record<StepId, StepRecord>;

type CrmRow = {
  id: string;
  name: string;
  service: string;
  value: number;
  stage: string;
  owner: string;
  score: number;
  tier: Tier;
  isNew?: boolean;
};

const SEED_ROWS: CrmRow[] = [
  { id: "LRK-4KQ2MA", name: "Mesa Verde HOA", service: "Electrical panel upgrade", value: 41000, stage: "Estimate requested", owner: "Marcus Lee", score: 88, tier: "Hot" },
  { id: "LRK-7TB0WE", name: "Theo Brandt", service: "Kitchen remodel", value: 32000, stage: "Qualified", owner: "Priya Shah", score: 71, tier: "Warm" },
  { id: "LRK-2HX9PL", name: "Halvorsen Dental Studio", service: "EV charger install", value: 9500, stage: "Qualified", owner: "Priya Shah", score: 64, tier: "Warm" },
  { id: "LRK-9ZN3CU", name: "Lina Okafor", service: "Outlet / small repair", value: 300, stage: "Nurture", owner: "Automated", score: 22, tier: "Nurture" },
];

const TIER_STYLE: Record<Tier, string> = {
  Hot: "bg-rose-50 text-rose-700 ring-rose-200",
  Warm: "bg-amber-50 text-amber-800 ring-amber-200",
  Nurture: "bg-sky-50 text-sky-700 ring-sky-200",
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const money = (n: number) => `$${n.toLocaleString("en-US")}`;

async function qualifyRemote(lead: Lead): Promise<Qualification> {
  try {
    const res = await fetch("/api/qualify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(lead),
    });
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as Qualification;
  } catch {
    return qualifyDeterministic(lead);
  }
}

type Results = {
  qual?: Qualification;
  enr?: ReturnType<typeof enrich>;
  crm?: ReturnType<typeof routeToCrm>;
  email?: ReturnType<typeof draftEmail>;
  slack?: ReturnType<typeof slackMessage>;
  booking?: ReturnType<typeof bookingLink>;
};

export default function WorkflowDemo() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [lead, setLead] = useState<Lead>(PRESETS[0].lead);
  const [steps, setSteps] = useState(emptySteps);
  const [selected, setSelected] = useState<StepId>("capture");
  const [tab, setTab] = useState<"output" | "input">("output");
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [finished, setFinished] = useState(false);
  const [results, setResults] = useState<Results>({});
  const [rows, setRows] = useState<CrmRow[]>(SEED_ROWS);
  const [error, setError] = useState("");
  const pipelineRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearInterval(timer.current);
  }, []);

  const update = (id: StepId, patch: Partial<StepRecord>) =>
    setSteps((s) => ({ ...s, [id]: { ...s[id], ...patch } }));

  const run = useCallback(
    async (input: Lead) => {
      if (!input.name.trim() || !/^\S+@\S+\.\S+$/.test(input.email.trim())) {
        setError("Please add a name and a valid email address.");
        return;
      }
      setError("");
      setRunning(true);
      setFinished(false);
      setSteps(emptySteps());
      setResults({});
      setRows((r) => r.map((x) => ({ ...x, isNew: false })));
      setTab("output");
      if (window.innerWidth < 1024) pipelineRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

      const t0 = performance.now();
      setElapsed(0);
      timer.current = window.setInterval(() => setElapsed(performance.now() - t0), 47);

      const exec = async <T,>(id: StepId, stepInput: unknown, fn: () => T | Promise<T>): Promise<T> => {
        const latency = STEPS.find((s) => s.id === id)!.latency;
        setSelected(id);
        update(id, { state: "running", input: stepInput });
        const s = performance.now();
        const [out] = await Promise.all([Promise.resolve(fn()), sleep(latency)]);
        update(id, { state: "done", output: out, ms: Math.round(performance.now() - s) });
        return out;
      };

      const captured = await exec("capture", { source: "website_form", form_id: "estimate-request", fields: input }, () => ({
        lead_id: `form_${Date.now().toString(36)}`,
        received_at: new Date().toISOString(),
        normalized: {
          ...input,
          name: input.name.trim(),
          email: input.email.trim().toLowerCase(),
          phone: input.phone.replace(/[^\d+]/g, "") || null,
        },
        validation: { email: "valid", spam_score: 0.02 },
      }));

      const qual = await exec("qualify", captured.normalized, () => qualifyRemote(input));
      setResults((r) => ({ ...r, qual }));

      const enr = await exec("enrich", { email: input.email, company: input.company || null, zip: input.zip, budget: input.budget }, () => enrich(input));
      setResults((r) => ({ ...r, enr }));

      const crm = await exec("crm", { lead: captured.normalized, score: qual.score, tier: qual.tier, enrichment: enr }, () => routeToCrm(input, qual, enr));
      setResults((r) => ({ ...r, crm }));
      setRows((r) => [
        {
          id: crm.record_id,
          name: input.company || input.name,
          service: input.service,
          value: crm.deal_value,
          stage: crm.stage,
          owner: crm.owner.split(" · ")[0],
          score: crm.lead_score,
          tier: crm.tier,
          isNew: true,
        },
        ...r.filter((x) => x.id !== crm.record_id),
      ]);

      const book = bookingLink(input, qual, crm);
      const email = await exec("email", { first_name: input.name.split(" ")[0], tier: qual.tier, service: input.service, owner: crm.owner, booking_url: book.url }, () =>
        draftEmail(input, qual, crm, book.url),
      );
      setResults((r) => ({ ...r, email }));

      const slack = await exec("slack", { record_id: crm.record_id, tier: qual.tier, score: qual.score, owner: crm.owner }, () => slackMessage(input, qual, crm, enr));
      setResults((r) => ({ ...r, slack }));

      const booking = await exec("booking", { record_id: crm.record_id, tier: qual.tier, email: input.email, phone: input.phone || null }, () => ({
        ...book,
        status: "sent",
      }));
      setResults((r) => ({ ...r, booking }));

      if (timer.current) window.clearInterval(timer.current);
      setElapsed(performance.now() - t0);
      setRunning(false);
      setFinished(true);
    },
    [],
  );

  const loadPreset = (i: number) => {
    setPresetIdx(i);
    setLead(PRESETS[i].lead);
  };

  const runNext = () => {
    const next = (presetIdx + 1) % PRESETS.length;
    loadPreset(next);
    run(PRESETS[next].lead);
  };

  const set = <K extends keyof Lead>(k: K, v: Lead[K]) => setLead((l) => ({ ...l, [k]: v }));
  const sel = steps[selected];
  const selMeta = STEPS.find((s) => s.id === selected)!;
  const doneCount = STEPS.filter((s) => steps[s.id].state === "done").length;
  const r = results;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* ---------- Lead form ---------- */}
        <form
          className="card p-5 sm:p-6 lg:col-span-5 xl:col-span-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(lead);
          }}
        >
          <p className="eyebrow">Step 1 · Submit a lead</p>
          <h3 className="mt-1 text-lg font-semibold text-slate-900">“Request an estimate” form</h3>
          <p className="mt-1 text-sm text-slate-600">
            On the website of {BUSINESS.name} (fictional). Pick a sample lead or type your own.
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Sample leads">
            {PRESETS.map((p, i) => (
              <button
                key={p.id}
                type="button"
                disabled={running}
                onClick={() => loadPreset(i)}
                className={`rounded-xl px-2.5 py-2 text-left ring-1 transition disabled:opacity-60 ${
                  presetIdx === i && lead === p.lead
                    ? "bg-indigo-50 ring-indigo-300"
                    : "bg-white ring-slate-200 hover:ring-slate-300"
                }`}
              >
                <span className="block text-[13px] font-semibold leading-tight text-slate-900">{p.label}</span>
                <span className="mt-0.5 block text-[11.5px] leading-snug text-slate-500">{p.hint}</span>
              </button>
            ))}
          </div>

          <fieldset disabled={running} className="mt-5 grid grid-cols-2 gap-3">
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
            <Field label="Project details" className="col-span-2">
              <textarea rows={5} className="input min-h-28 resize-y" value={lead.message} onChange={(e) => set("message", e.target.value)} />
            </Field>
          </fieldset>

          {error && <p className="mt-3 text-sm font-medium text-rose-600">{error}</p>}

          <button type="submit" disabled={running} className="btn-primary mt-5 w-full">
            {running ? (
              <>
                <span className="size-2 animate-pulse rounded-full bg-white" /> Running workflow…
              </>
            ) : (
              <>
                Run workflow <Icons.arrow className="size-4" />
              </>
            )}
          </button>
        </form>

        {/* ---------- Pipeline ---------- */}
        <div ref={pipelineRef} className="card scroll-mt-24 p-5 sm:p-6 lg:col-span-7 xl:col-span-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="eyebrow">Step 2 · Watch it run</p>
            <p className="font-mono text-xs tabular-nums text-slate-500" aria-live="polite">
              {doneCount}/{STEPS.length} · {(elapsed / 1000).toFixed(2)}s
            </p>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-[width] duration-500"
              style={{ width: `${(doneCount / STEPS.length) * 100}%` }}
            />
          </div>
          <ol className="mt-4">
            {STEPS.map((s, i) => {
              const st = steps[s.id];
              const Icon = Icons[s.id];
              const active = selected === s.id;
              return (
                <li key={s.id} className="relative pb-2.5 last:pb-0">
                  {i < STEPS.length - 1 && (
                    <span
                      aria-hidden
                      className={`absolute left-[22px] top-11 bottom-0 w-0.5 rounded transition-colors duration-500 ${
                        st.state === "done" ? "bg-indigo-400" : "bg-slate-200"
                      }`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setSelected(s.id)}
                    className={`relative flex w-full items-center gap-3 rounded-xl p-1.5 pr-2 text-left transition ${
                      active ? "bg-slate-50 ring-1 ring-slate-200" : "hover:bg-slate-50"
                    }`}
                    aria-pressed={active}
                  >
                    <span
                      className={`relative grid size-8 shrink-0 place-items-center rounded-lg ring-1 transition-colors duration-300 ${
                        st.state === "done"
                          ? "bg-indigo-600 text-white ring-indigo-600"
                          : st.state === "running"
                            ? "bg-white text-indigo-600 ring-indigo-400"
                            : "bg-white text-slate-400 ring-slate-200"
                      }`}
                    >
                      {st.state === "running" && <span className="absolute inset-0 animate-ping rounded-lg ring-2 ring-indigo-300" />}
                      {st.state === "done" ? <Icons.check className="size-4" /> : <Icon className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900">{s.title}</span>
                      <span className="block truncate text-xs text-slate-500">{s.tool}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-500">
                      {st.state === "done" ? `${st.ms}ms` : st.state === "running" ? "…" : ""}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* ---------- Inspector ---------- */}
        <aside className="card flex min-w-0 flex-col p-5 sm:p-6 lg:col-span-12 xl:col-span-5" aria-label="Node inspector">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow">Node inspector</p>
              <h3 className="mt-1 text-lg font-semibold text-slate-900">{selMeta.title}</h3>
              <p className="mt-0.5 text-sm text-slate-600">{selMeta.desc}</p>
            </div>
            <StatusPill state={sel.state} ms={sel.ms} />
          </div>
          <div className="mt-4 inline-flex self-start rounded-lg bg-slate-100 p-1 text-sm" role="tablist">
            {(["output", "input"] as const).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`rounded-md px-3 py-1 font-medium capitalize transition ${
                  tab === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {t} JSON
              </button>
            ))}
          </div>
          <div className="mt-3 max-h-[440px] min-h-56 flex-1 overflow-y-auto rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
            {sel[tab] == null ? (
              <p className="text-sm text-slate-500">
                {sel.state === "running" ? "Waiting for this node to finish…" : "Run the workflow to see this node's data."}
              </p>
            ) : (
              <JsonView value={sel[tab]} />
            )}
          </div>
          {selected === "qualify" && r.qual && (
            <p className="mt-3 text-xs text-slate-500">
              {r.qual.mode === "live"
                ? `Live AI scoring via ${r.qual.model}.`
                : "Demo mode: deterministic rules engine. Set ANTHROPIC_API_KEY to score with a live model."}
            </p>
          )}
        </aside>
      </div>

      {/* ---------- Run summary ---------- */}
      <div
        className={`card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between transition ${
          finished ? "opacity-100" : "opacity-70"
        }`}
      >
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <Stat label="Status" value={finished ? "Completed" : running ? "Running…" : "Ready"} />
          <Stat label="Total run time" value={`${(elapsed / 1000).toFixed(2)} s`} mono />
          <Stat label="Steps" value={`${doneCount} / ${STEPS.length}`} mono />
          <Stat label="Scoring mode" value={r.qual ? (r.qual.mode === "live" ? "Live AI" : "Demo (rules)") : "—"} />
        </div>
        <button type="button" onClick={runNext} disabled={running} className="btn-secondary w-full sm:w-auto">
          <Icons.refresh className="size-4" /> Run again with another lead
        </button>
      </div>

      {/* ---------- Outputs ---------- */}
      <div className="grid gap-6 lg:grid-cols-3">
        <OutputCard title="AI lead score" tool="Qualification node" ready={!!r.qual}>
          {r.qual && <ScoreCard q={r.qual} />}
        </OutputCard>

        <OutputCard title="CRM pipeline" tool="HubSpot / GoHighLevel (mock)" ready className="lg:col-span-2">
          <CrmTable rows={rows} />
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-200 pt-4">
            <Stat label="Open pipeline" value={money(rows.reduce((s, x) => s + x.value, 0))} mono />
            <Stat label="Hot leads" value={String(rows.filter((x) => x.tier === "Hot").length)} mono />
            <Stat label="Avg. score" value={String(Math.round(rows.reduce((s, x) => s + x.score, 0) / rows.length))} mono />
          </div>
        </OutputCard>

        <OutputCard title="Follow-up email draft" tool="LLM + Gmail" ready={!!r.email}>
          {r.email && (
            <div className="text-sm">
              <dl className="space-y-1 border-b border-slate-200 pb-3 text-[13px]">
                <div className="flex gap-2">
                  <dt className="w-14 shrink-0 text-slate-500">To</dt>
                  <dd className="min-w-0 break-all text-slate-800">{r.email.to}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-14 shrink-0 text-slate-500">Subject</dt>
                  <dd className="min-w-0 font-medium text-slate-900">{r.email.subject}</dd>
                </div>
              </dl>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-700 [overflow-wrap:anywhere]">{r.email.body}</p>
              <p className="mt-3 inline-flex rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-600">
                {r.email.send_mode.replaceAll("_", " ")}
              </p>
            </div>
          )}
        </OutputCard>

        <OutputCard title="Team notification" tool="Slack" ready={!!r.slack}>
          {r.slack && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <p className="font-semibold text-slate-900">
                {r.slack.channel}
              </p>
              <div className="mt-3 flex gap-3">
                <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-600 text-xs font-bold text-white">LB</div>
                <div className="min-w-0">
                  <p className="text-[13px]">
                    <span className="font-semibold text-slate-900">Lead Bot</span>{" "}
                    <span className="rounded bg-slate-100 px-1 text-[10px] font-semibold uppercase text-slate-500">app</span>
                  </p>
                  <p className="mt-1 text-slate-800">
                    {r.slack.mention && <span className="rounded bg-sky-50 px-1 text-sky-700">{r.slack.mention}</span>} {r.slack.text}
                  </p>
                  <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px]">
                    {Object.entries(r.slack.fields).map(([k, v]) => (
                      <div key={k} className="min-w-0">
                        <dt className="text-slate-500">{k}</dt>
                        <dd className="font-medium text-slate-800">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-2 border-l-2 border-slate-200 pl-2 text-[13px] text-slate-600">{r.slack.why}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {r.slack.buttons.map((b) => (
                      <span key={b} className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700">
                        {b}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </OutputCard>

        <OutputCard title="Booking link sent" tool="Calendly + Twilio SMS" ready={!!r.booking}>
          {r.booking && (
            <div className="space-y-3 text-sm">
              <div className="flex flex-wrap gap-2">
                {r.booking.channels.map((c) => (
                  <span key={c} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    <Icons.check className="size-3.5" /> Sent via {c}
                  </span>
                ))}
              </div>
              <a className="block break-all rounded-lg bg-slate-50 p-3 font-mono text-[12px] text-indigo-700 ring-1 ring-slate-200" href="#demo" onClick={(e) => e.preventDefault()}>
                {r.booking.url}
              </a>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Suggested slots</p>
                <ul className="mt-1.5 flex flex-wrap gap-2">
                  {r.booking.suggested_slots.map((s) => (
                    <li key={s} className="rounded-md bg-white px-2 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
              {r.booking.sms_preview && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">SMS preview</p>
                  <p className="mt-1.5 rounded-2xl rounded-bl-sm bg-emerald-500 px-3.5 py-2.5 text-[13px] leading-snug text-white [overflow-wrap:anywhere]">
                    {r.booking.sms_preview}
                  </p>
                </div>
              )}
            </div>
          )}
        </OutputCard>
      </div>
    </div>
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

function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-0.5 text-base font-semibold text-slate-900 ${mono ? "font-mono tabular-nums" : ""}`}>{value}</p>
    </div>
  );
}

function StatusPill({ state, ms }: { state: StepState; ms: number }) {
  const cls =
    state === "done"
      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
      : state === "running"
        ? "bg-indigo-50 text-indigo-700 ring-indigo-200"
        : "bg-slate-50 text-slate-500 ring-slate-200";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${cls}`}>
      <span className={`size-1.5 rounded-full ${state === "done" ? "bg-emerald-500" : state === "running" ? "animate-pulse bg-indigo-500" : "bg-slate-300"}`} />
      {state === "done" ? `Done · ${ms}ms` : state === "running" ? "Running" : "Idle"}
    </span>
  );
}

function OutputCard({
  title,
  tool,
  ready,
  className = "",
  children,
}: {
  title: string;
  tool: string;
  ready: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`card min-w-0 p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500">{tool}</p>
      </div>
      <div className="mt-4">
        {ready ? (
          <div className="animate-[fadeUp_.45s_ease-out]">{children}</div>
        ) : (
          <div className="space-y-2.5" aria-hidden>
            <div className="h-3 w-3/4 rounded bg-slate-100" />
            <div className="h-3 w-full rounded bg-slate-100" />
            <div className="h-3 w-5/6 rounded bg-slate-100" />
            <div className="h-3 w-2/3 rounded bg-slate-100" />
            <p className="pt-2 text-xs text-slate-400">Appears when this step runs</p>
          </div>
        )}
      </div>
    </section>
  );
}

function ScoreCard({ q }: { q: Qualification }) {
  const deg = (q.score / 100) * 360;
  return (
    <div>
      <div className="flex items-center gap-4">
        <div
          className="grid size-20 shrink-0 place-items-center rounded-full"
          style={{ background: `conic-gradient(#4f46e5 ${deg}deg, #e2e8f0 ${deg}deg)` }}
        >
          <div className="grid size-16 place-items-center rounded-full bg-white">
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">{q.score}</span>
          </div>
        </div>
        <div className="min-w-0">
          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${TIER_STYLE[q.tier]}`}>{q.tier} lead</span>
          <p className="mt-1.5 text-sm leading-snug text-slate-700">{q.summary}</p>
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
  return (
    <>
      {/* Cards on small screens */}
      <ul className="space-y-3 md:hidden">
        {rows.map((x) => (
          <li
            key={x.id}
            className={`rounded-xl p-3.5 ring-1 transition-colors duration-700 ${x.isNew ? "bg-indigo-50 ring-indigo-200" : "bg-white ring-slate-200"}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{x.name}</p>
                <p className="text-[13px] text-slate-500">{x.service}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${TIER_STYLE[x.tier]}`}>
                {x.score} · {x.tier}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-slate-600">
              <span>{money(x.value)}</span>
              <span>{x.stage}</span>
              <span>{x.owner}</span>
            </div>
          </li>
        ))}
      </ul>
      {/* Table on md+ */}
      <div className="hidden md:block">
        <table className="w-full table-fixed text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th className="w-[28%] pb-2 font-semibold">Contact</th>
              <th className="w-[13%] pb-2 font-semibold">Value</th>
              <th className="w-[21%] pb-2 font-semibold">Stage</th>
              <th className="w-[18%] pb-2 font-semibold">Owner</th>
              <th className="w-[20%] pb-2 text-right font-semibold">Score</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.id} className={`border-b border-slate-100 transition-colors duration-700 last:border-0 ${x.isNew ? "bg-indigo-50/70" : ""}`}>
                <td className="py-2.5 pr-3 align-top">
                  <p className="truncate font-medium text-slate-900">
                    {x.isNew && <span className="mr-1.5 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">New</span>}
                    {x.name}
                  </p>
                  <p className="truncate text-xs text-slate-500">{x.service}</p>
                </td>
                <td className="py-2.5 pr-3 align-top font-mono tabular-nums text-slate-700">{money(x.value)}</td>
                <td className="py-2.5 pr-3 align-top text-slate-700">{x.stage}</td>
                <td className="py-2.5 pr-3 align-top text-slate-700">{x.owner}</td>
                <td className="py-2.5 text-right align-top">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${TIER_STYLE[x.tier]}`}>
                    {x.score} · {x.tier}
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
