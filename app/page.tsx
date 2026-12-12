import { readFileSync } from "node:fs";
import path from "node:path";
import Image from "next/image";
import AgentDemo from "@/components/AgentDemo";
import { CodeBlock } from "@/components/CodeBlock";
import { Icons } from "@/components/icons";

const GITHUB = "https://github.com/kennysabangan";
const EMAIL = "hello@scalesolving.com";

// Show the real tool definition from the source file, so the snippet never drifts from the code.
const toolSource = readFileSync(path.join(process.cwd(), "lib/agent/tools.ts"), "utf8");
const TOOL_SNIPPET = toolSource.split("// #region tool-definition")[1].split("// #endregion")[0].trim();

const TOOL_LIST = [
  ["record_qualification", "LLM's score, tier, confidence and reasons"],
  ["update_crm_record", "Upsert contact + deal, stage and owner"],
  ["book_calendar_slot", "Hold the next open slot, return confirm link"],
  ["send_followup_email", "Personalized reply in your brand voice"],
  ["post_slack_alert", "Ping the right channel and owner"],
  ["request_human_review", "Pause and ask a person when unsure"],
];

const USE_CASES = [
  {
    title: "Inbound lead qualification",
    body: "Score every form, chat or ad lead in seconds, route hot ones to sales with a booked call, and nurture the rest automatically.",
    stack: "Webflow · HubSpot · Gmail · Calendly · Slack",
  },
  {
    title: "Replace a fragile Zapier or Make flow",
    body: "Rebuild a 30-step zap that keeps breaking as typed, tested code with retries, logging and one place to change the logic.",
    stack: "TypeScript · Vercel · your existing APIs",
  },
  {
    title: "Add an AI step to an n8n workflow",
    body: "Keep n8n for orchestration and call a custom agent endpoint for the parts that need judgement, like scoring or drafting replies.",
    stack: "n8n HTTP node · Claude / OpenAI · webhooks",
  },
  {
    title: "GoHighLevel appointment setter",
    body: "Qualify new contacts, move opportunities between pipeline stages, and offer calendar slots by SMS or email without manual triage.",
    stack: "GoHighLevel API · Twilio · Google Calendar",
  },
  {
    title: "Human-in-the-loop approvals",
    body: "Let AI draft and decide, but pause for a manager in Slack before anything risky or customer-facing goes out.",
    stack: "Slack · CRM · audit log",
  },
  {
    title: "Real-estate or clinic intake",
    body: "Triage inquiries by budget, location and urgency, assign the right agent or provider, and confirm a viewing or appointment.",
    stack: "Forms · CRM · calendar · SMS",
  },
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
              <span className="block truncate text-xs text-slate-500">
                <span className="sm:hidden">AI Lead Agent</span>
                <span className="hidden sm:inline">AI Lead-Qualification Agent</span>
              </span>
            </span>
          </a>
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a className="hover:text-slate-900" href="#demo">Live demo</a>
            <a className="hover:text-slate-900" href="#code">Code</a>
            <a className="hover:text-slate-900" href="#use-cases">Use cases</a>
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
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
                <span className="size-1.5 rounded-full bg-indigo-500" /> AI Lead-Qualification Agent · tool calling
              </p>
              <h1 className="mt-5 text-4xl font-semibold tracking-tight text-balance text-slate-900 sm:text-5xl lg:text-[3.3rem] lg:leading-[1.06]">
                An AI agent that qualifies every lead and does the follow-up.
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-pretty text-slate-600">
                Custom-coded AI automation that replaces or extends n8n / Make / Zapier flows: integrates your CRM, email,
                calendar and Slack via APIs.
              </p>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-pretty text-slate-500">
                A new lead arrives, the LLM scores it, then calls typed tools to update the CRM, send a personal email, book a
                slot and alert your team. When it isn&apos;t sure, it stops and asks a person.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#demo" className="btn-primary">
                  Run the agent <Icons.arrow className="size-4" />
                </a>
                <a href="#code" className="btn-secondary">
                  <Icons.code className="size-4" /> See the TypeScript
                </a>
              </div>
              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-slate-200 pt-6">
                {[
                  ["6", "typed tools"],
                  ["< 0.7", "confidence → human review"],
                  ["0", "required API keys"],
                ].map(([v, l]) => (
                  <div key={l} className="min-w-0">
                    <dt className="sr-only">{l}</dt>
                    <dd className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{v}</dd>
                    <dd className="mt-1 text-xs leading-snug text-slate-500 sm:text-sm">{l}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative min-w-0">
              <div className="relative aspect-[4/5] overflow-hidden rounded-3xl shadow-2xl shadow-slate-900/15 ring-1 ring-slate-900/5 sm:aspect-square lg:aspect-[4/5]">
                <Image
                  src="/images/electrician.jpg"
                  alt="Electrician in a hard hat working on a wall-mounted electrical panel"
                  fill
                  priority
                  sizes="(min-width: 1024px) 560px, 100vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 via-transparent to-transparent" />
                <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white/95 p-4 shadow-xl backdrop-blur sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-80">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Agent run · 4.9s</p>
                    <p className="rounded-full bg-rose-50 px-2 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200">Hot · 92</p>
                  </div>
                  <ul className="mt-2.5 space-y-1.5">
                    {["update_crm_record", "book_calendar_slot", "send_followup_email", "post_slack_alert"].map((t) => (
                      <li key={t} className="flex items-center gap-2 text-[13px]">
                        <span className="grid size-4 shrink-0 place-items-center rounded bg-indigo-600 text-white">
                          <Icons.check className="size-3" />
                        </span>
                        <code className="min-w-0 truncate font-mono text-slate-800">{t}()</code>
                      </li>
                    ))}
                  </ul>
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
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance text-slate-900 sm:text-4xl">Watch the agent work a lead</h2>
              <p className="mt-3 text-base leading-relaxed text-pretty text-slate-600 sm:text-lg">
                Send one of three sample leads. Every LLM decision and tool call shows up in the run log with timing and the
                exact JSON in and out. Try <span className="font-semibold text-slate-800">Mixed signals</span> to see the
                human-approval step.
              </p>
            </div>
            <div className="mt-10">
              <AgentDemo />
            </div>
          </div>
        </section>

        {/* ---------------- Code ---------------- */}
        <section id="code" className="scroll-mt-16 border-t border-slate-200 bg-white py-16 sm:py-24">
          <div className="container-x grid gap-10 lg:grid-cols-5 lg:gap-14">
            <div className="min-w-0 lg:col-span-2">
              <p className="eyebrow">Under the hood</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance text-slate-900 sm:text-4xl">Clean, typed tool definitions</h2>
              <p className="mt-3 text-base leading-relaxed text-pretty text-slate-600">
                Each tool pairs the JSON Schema the model sees with a typed TypeScript handler that does the work. The agent
                loop is about 100 lines, and the planner is swappable: Claude, OpenAI, or a deterministic mock for tests.
              </p>
              <ul className="mt-6 divide-y divide-slate-100 rounded-2xl ring-1 ring-slate-200">
                {TOOL_LIST.map(([name, desc]) => (
                  <li key={name} className="px-4 py-3">
                    <code className="font-mono text-[13px] font-semibold text-indigo-700">{name}()</code>
                    <p className="text-sm text-slate-600">{desc}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm leading-relaxed text-slate-600">
                Guardrails live in code, not only in the prompt: customer-facing tools marked{" "}
                <code className="rounded bg-slate-100 px-1 font-mono text-[13px] text-slate-800">requiresApproval</code> are
                blocked for low-confidence leads until a person has reviewed them.
              </p>
            </div>
            <div className="min-w-0 lg:col-span-3">
              <CodeBlock code={TOOL_SNIPPET} filename="lib/agent/tools.ts" />
            </div>
          </div>
        </section>

        {/* ---------------- Custom vs no-code ---------------- */}
        <section id="why" className="scroll-mt-16 border-t border-slate-200 py-16 sm:py-24">
          <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl ring-1 ring-slate-900/5">
              <Image
                src="/images/team-laptops.jpg"
                alt="Two colleagues working on laptops in a bright office"
                fill
                sizes="(min-width: 1024px) 560px, 100vw"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="eyebrow">Custom code or no-code?</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance text-slate-900 sm:text-4xl">
                Replace your n8n, Make or Zapier flow, or extend it
              </h2>
              <ul className="mt-8 space-y-6">
                {[
                  ["Replace", "When a flow has grown into dozens of steps, filters and paths, custom code is easier to test, version, debug and change, and usually cheaper per run."],
                  ["Extend", "Keep your existing n8n, Make or Zapier scenario and call this agent as one webhook step for the parts that need AI judgement."],
                  ["Integrate", "Direct API connections to HubSpot, GoHighLevel, Salesforce, Gmail, Outlook, Google Calendar, Calendly, Slack and Twilio."],
                  ["Own it", "Runs on your own Vercel or cloud account, with your API keys and a full log of every decision the agent made."],
                ].map(([t, d]) => (
                  <li key={t} className="flex gap-4">
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200">
                      <Icons.check className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900">{t}</h3>
                      <p className="mt-1 text-slate-600">{d}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ---------------- Use cases ---------------- */}
        <section id="use-cases" className="scroll-mt-16 border-t border-slate-200 bg-white py-16 sm:py-24">
          <div className="container-x">
            <div className="max-w-2xl">
              <p className="eyebrow">Use cases</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance text-slate-900 sm:text-4xl">Projects this pattern fits</h2>
              <p className="mt-3 text-base leading-relaxed text-pretty text-slate-600 sm:text-lg">
                The same agent, tools and approval step adapt to most “AI + CRM + follow-up” jobs.
              </p>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {USE_CASES.map((u) => (
                <article key={u.title} className="card flex min-w-0 flex-col p-6">
                  <h3 className="font-semibold text-slate-900">{u.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{u.body}</p>
                  <p className="mt-4 text-xs font-medium text-indigo-700">{u.stack}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- About / contact ---------------- */}
        <section id="contact" className="scroll-mt-16 border-t border-slate-200 py-16 sm:py-24">
          <div className="container-x">
            <div className="grid overflow-hidden rounded-3xl bg-slate-900 lg:grid-cols-5">
              <div className="min-w-0 p-8 sm:p-12 lg:col-span-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-indigo-300">About the builder</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance text-white sm:text-4xl">Kenneth Sabangan, founder of ScaleSolving LLC</h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-pretty text-slate-300 sm:text-lg">
                  I&apos;ve been writing code since 2020 (6+ years) and now run ScaleSolving, an AI automation agency. I build
                  custom AI agents and integrations that plug into the tools your team already uses.
                </p>
                <ul className="mt-6 grid gap-3 text-sm text-slate-200 sm:grid-cols-2">
                  {["Discovery call & process map", "Typed, tested TypeScript code", "Prompts tuned on your real leads", "Handoff docs, walkthrough video & support"].map((x) => (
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
                  Built for home-service companies, clinics, agencies and any team that lives on inbound leads.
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
