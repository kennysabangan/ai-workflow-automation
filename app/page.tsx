import Image from "next/image";
import WorkflowDemo from "@/components/WorkflowDemo";
import { Icons } from "@/components/icons";

const GITHUB = "https://github.com/kennysabangan";
const EMAIL = "hello@scalesolving.com";

const TOOLS = [
  {
    name: "n8n",
    mono: "n8",
    role: "Orchestration",
    body: "Self-hostable workflow engine. Webhook trigger, IF/Switch routing and HTTP nodes map one-to-one onto this pipeline, with full run history.",
    steps: ["Capture", "Routing", "Enrichment"],
  },
  {
    name: "Make",
    mono: "Mk",
    role: "Orchestration",
    body: "Visual scenarios with routers and filters. Great when your team wants to see and tweak each branch without touching code.",
    steps: ["Capture", "Routing"],
  },
  {
    name: "Zapier",
    mono: "Zp",
    role: "Orchestration",
    body: "Fastest path for simple stacks: Catch Hook → AI by Zapier or OpenAI → Paths for Hot / Warm / Nurture → CRM, Slack, email.",
    steps: ["Capture", "Notifications"],
  },
  {
    name: "OpenAI / Claude",
    mono: "AI",
    role: "Intelligence",
    body: "Scores and explains each lead with structured JSON output, then writes the personalized follow-up in your brand voice.",
    steps: ["Qualification", "Email draft"],
  },
  {
    name: "HubSpot",
    mono: "Hs",
    role: "CRM",
    body: "Creates or updates the contact and deal, sets pipeline stage, owner and lead score properties, and logs the email on the timeline.",
    steps: ["CRM routing"],
  },
  {
    name: "GoHighLevel",
    mono: "GH",
    role: "CRM + messaging",
    body: "Popular with agencies and local businesses: opportunities, pipelines, calendars and SMS in one place, triggered by the same workflow.",
    steps: ["CRM routing", "Booking", "SMS"],
  },
];

const MAPPING = [
  ["Capture lead", "Webhook / form trigger", "n8n · Make · Zapier · GoHighLevel forms"],
  ["AI qualification", "LLM with structured output", "OpenAI · Claude"],
  ["Enrichment", "HTTP request to data APIs", "n8n HTTP node · Make HTTP · Zapier Webhooks"],
  ["Route to CRM", "Create contact + deal, assign owner", "HubSpot · GoHighLevel"],
  ["Follow-up email", "LLM draft + email send", "OpenAI · Claude · Gmail · Outlook"],
  ["Team notification", "Channel message with context", "Slack · Microsoft Teams"],
  ["Booking link", "Calendar link by email + SMS", "Calendly · GoHighLevel calendars · Twilio"],
];

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
        <div className="container-x flex h-16 items-center justify-between gap-4">
          <a href="#top" className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-slate-900 text-sm font-bold tracking-tight text-white">KS</span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold text-slate-900">Kenneth Sabangan</span>
              <span className="block truncate text-xs text-slate-500">AI Workflow Automation</span>
            </span>
          </a>
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a className="hover:text-slate-900" href="#demo">Live demo</a>
            <a className="hover:text-slate-900" href="#how">How it works</a>
            <a className="hover:text-slate-900" href="#tools">Tools</a>
            <a className="hover:text-slate-900" href="#contact">About</a>
          </nav>
          <a href={`mailto:${EMAIL}`} className="btn-primary shrink-0 px-4 py-2">
            Work with me
          </a>
        </div>
      </header>

      <main id="top">
        {/* ---------------- Hero ---------------- */}
        <section className="relative overflow-hidden bg-white">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_60%_at_70%_0%,rgba(99,102,241,0.12),transparent_70%)]"
          />
          <div className="container-x relative grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
                <span className="size-1.5 rounded-full bg-indigo-500" /> Interactive demo · AI lead intake
              </p>
              <h1 className="mt-5 text-4xl font-semibold tracking-tight text-balance text-slate-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.05]">
                From web form to booked call in seconds, not days.
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-pretty text-slate-600">
                Watch the lead-intake automation I build for service businesses run step by step: AI scores every lead,
                enriches it, updates your CRM, drafts a personal follow-up, alerts your team and sends a booking link.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#demo" className="btn-primary">
                  Run the live demo <Icons.arrow className="size-4" />
                </a>
                <a href="#tools" className="btn-secondary">
                  See the tools it maps to
                </a>
              </div>
              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-slate-200 pt-6">
                {[
                  ["7", "automated steps"],
                  ["~5 s", "form to booking link"],
                  ["0", "required API keys"],
                ].map(([v, l]) => (
                  <div key={l}>
                    <dt className="sr-only">{l}</dt>
                    <dd className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{v}</dd>
                    <dd className="mt-1 text-xs leading-snug text-slate-500 sm:text-sm">{l}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative">
              <div className="relative aspect-[4/5] overflow-hidden rounded-3xl shadow-2xl shadow-slate-900/15 ring-1 ring-slate-900/5 sm:aspect-[5/5] lg:aspect-[4/5]">
                <Image
                  src="/images/electrician.jpg"
                  alt="Electrician in a hard hat working on a wall-mounted electrical panel"
                  fill
                  priority
                  sizes="(min-width: 1024px) 560px, 100vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/45 via-transparent to-transparent" />
                <div className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-lg">
                  <Icons.check className="size-3.5" /> Booking link sent
                </div>
                <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white/95 p-4 shadow-xl backdrop-blur sm:inset-x-auto sm:left-5 sm:bottom-5 sm:w-80">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">New lead · 2s ago</p>
                      <p className="truncate text-sm font-semibold text-slate-900">Cedar Row Properties</p>
                      <p className="truncate text-xs text-slate-500">24-unit electrical panel upgrade</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-2xl font-bold tabular-nums text-slate-900">92</p>
                      <p className="rounded-full bg-rose-50 px-2 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200">Hot</p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-1">
                    {Array.from({ length: 7 }).map((_, i) => (
                      <span key={i} className="h-1 flex-1 rounded-full bg-indigo-500" />
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-center text-xs text-slate-500">
                Sample client: Larkspur Home Services, a fictional Austin electrical &amp; remodeling company.
              </p>
            </div>
          </div>
        </section>

        {/* ---------------- Demo ---------------- */}
        <section id="demo" className="scroll-mt-16 border-t border-slate-200 py-16 sm:py-24">
          <div className="container-x">
            <div className="max-w-2xl">
              <p className="eyebrow">Live demo</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance text-slate-900 sm:text-4xl">
                Run a lead through the pipeline
              </h2>
              <p className="mt-3 text-base leading-relaxed text-pretty text-slate-600 sm:text-lg">
                Pick one of three sample leads (or type your own) and press Run. Click any node to inspect the exact JSON
                it received and produced. Everything runs in your browser with simulated API latency.
              </p>
            </div>
            <div className="mt-10">
              <WorkflowDemo />
            </div>
          </div>
        </section>

        {/* ---------------- How it works ---------------- */}
        <section id="how" className="scroll-mt-16 border-t border-slate-200 bg-white py-16 sm:py-24">
          <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl ring-1 ring-slate-900/5">
              <Image
                src="/images/team-laptops.jpg"
                alt="Two colleagues reviewing work together on a laptop in a bright office"
                fill
                sizes="(min-width: 1024px) 560px, 100vw"
                className="object-cover"
              />
            </div>
            <div>
              <p className="eyebrow">Why it matters</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance text-slate-900 sm:text-4xl">
                Your team only spends time on leads worth calling
              </h2>
              <ul className="mt-8 space-y-6">
                {[
                  [
                    "Speed to lead, automatically",
                    "Every inquiry gets a personal reply and a booking link within seconds, even at 11 PM on a Sunday.",
                  ],
                  [
                    "AI that shows its work",
                    "Scores come with reasons (budget, timeline, fit, location) so your team trusts the routing and can tune it.",
                  ],
                  [
                    "Your CRM stays clean",
                    "Contacts, deals, owners and stages are set the same way every time. No copy-paste, no forgotten follow-ups.",
                  ],
                  [
                    "Safe by default",
                    "Hot leads send instantly; everything else can wait for a one-click human review before it goes out.",
                  ],
                ].map(([t, d]) => (
                  <li key={t} className="flex gap-4">
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200">
                      <Icons.check className="size-4" />
                    </span>
                    <div>
                      <h3 className="font-semibold text-slate-900">{t}</h3>
                      <p className="mt-1 text-slate-600">{d}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ---------------- Tools ---------------- */}
        <section id="tools" className="scroll-mt-16 border-t border-slate-200 py-16 sm:py-24">
          <div className="container-x">
            <div className="max-w-2xl">
              <p className="eyebrow">Tools</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance text-slate-900 sm:text-4xl">
                The same pattern, on the stack you already use
              </h2>
              <p className="mt-3 text-base leading-relaxed text-pretty text-slate-600 sm:text-lg">
                This demo is plain TypeScript so you can read every step. In production I build it on whichever platform
                fits your team, budget and data rules.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {TOOLS.map((t) => (
                <article key={t.name} className="card flex flex-col p-6">
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-slate-900 font-mono text-sm font-bold text-white">
                      {t.mono}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900">{t.name}</h3>
                      <p className="text-xs font-medium text-slate-500">{t.role}</p>
                    </div>
                  </div>
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-slate-600">{t.body}</p>
                  <ul className="mt-4 flex flex-wrap gap-1.5">
                    {t.steps.map((s) => (
                      <li key={s} className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                        {s}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>

            <div className="card mt-8 overflow-hidden">
              <div className="border-b border-slate-200 px-6 py-4">
                <h3 className="font-semibold text-slate-900">Step-by-step tool mapping</h3>
              </div>
              <ul className="divide-y divide-slate-100">
                {MAPPING.map(([step, what, tools], i) => (
                  <li key={step} className="grid gap-1 px-6 py-4 md:grid-cols-[2rem_1fr_1.2fr_1.4fr] md:items-center md:gap-4">
                    <span className="hidden font-mono text-xs text-slate-400 md:block">{String(i + 1).padStart(2, "0")}</span>
                    <span className="font-medium text-slate-900">{step}</span>
                    <span className="text-sm text-slate-600">{what}</span>
                    <span className="text-sm font-medium text-indigo-700">{tools}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ---------------- About / contact ---------------- */}
        <section id="contact" className="scroll-mt-16 border-t border-slate-200 bg-white py-16 sm:py-24">
          <div className="container-x">
            <div className="grid overflow-hidden rounded-3xl bg-slate-900 lg:grid-cols-5">
              <div className="p-8 sm:p-12 lg:col-span-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-indigo-300">About the builder</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance text-white sm:text-4xl">
                  Kenneth Sabangan, founder of ScaleSolving LLC
                </h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-pretty text-slate-300 sm:text-lg">
                  I&apos;ve been writing code since 2020 (6+ years) and now run ScaleSolving, an AI automation agency. I design,
                  build and document workflows like this one so your leads, CRM and team stay in sync without extra hires.
                </p>
                <ul className="mt-6 grid gap-3 text-sm text-slate-200 sm:grid-cols-2">
                  {[
                    "Discovery call & process map",
                    "Build on n8n, Make, Zapier or custom code",
                    "AI prompts tuned on your real leads",
                    "Handoff docs, walkthrough video & support",
                  ].map((x) => (
                    <li key={x} className="flex items-start gap-2">
                      <Icons.check className="mt-0.5 size-4 shrink-0 text-indigo-300" /> {x}
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <a href={`mailto:${EMAIL}`} className="btn-primary bg-white text-slate-900 shadow-none hover:bg-slate-100">
                    {EMAIL}
                  </a>
                  <a
                    href={GITHUB}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/10"
                  >
                    View GitHub
                  </a>
                </div>
              </div>
              <div className="relative min-h-64 lg:col-span-2 lg:min-h-full">
                <Image
                  src="/images/bathroom-remodel.jpg"
                  alt="Freshly remodeled bathroom with glass shower and double vanity"
                  fill
                  sizes="(min-width: 1024px) 480px, 100vw"
                  className="object-cover"
                />
                <p className="absolute bottom-4 left-4 right-4 rounded-xl bg-white/95 px-4 py-3 text-xs leading-snug text-slate-700 shadow-lg sm:right-auto sm:max-w-xs">
                  Typical clients: home-service companies, clinics, agencies and other teams that live on inbound leads.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="container-x flex flex-col gap-3 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Built by{" "}
            <a href={GITHUB} target="_blank" rel="noreferrer" className="font-semibold text-slate-800 underline-offset-4 hover:underline">
              Kenneth Sabangan
            </a>
          </p>
          <p className="text-pretty">All businesses, people and data in this demo are fictional sample data.</p>
        </div>
      </footer>
    </>
  );
}
