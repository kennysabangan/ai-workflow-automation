import { readFileSync } from "node:fs";
import path from "node:path";
import { CodeBlock } from "@/components/CodeBlock";
import { Icons } from "@/components/icons";
import { Studio } from "@/components/studio/Studio";

const GITHUB = "https://github.com/kennysabangan";
const REPO = `${GITHUB}/ai-workflow-automation`;
const EMAIL = "hello@scalesolving.com";

// Show the real step from the source file, so the snippet never drifts from the code.
const source = readFileSync(path.join(process.cwd(), "lib/workflows/support.ts"), "utf8");
const region = source.split("// #region routing-step")[1].split("// #endregion")[0].replace(/^\n+|\s+$/g, "");
const STEP_SNIPPET = region.replace(/^ {4}/gm, "");

const BUILD_ROWS = [
  ["Integrations", "Typed stand-ins that return realistic records", "Your HubSpot, QuickBooks, Stripe, Slack and email accounts"],
  ["AI steps", "Deterministic rules, so every run is repeatable", "An LLM with schema-checked output, tested on your past data"],
  ["Approvals", "Buttons on this page", "Slack or email, sent to whoever owns the decision"],
  ["Failures", "Bad input stops the run and says why", "Retries, alerts and a replay button for failed runs"],
  ["Hosting", "This public site", "Your cloud account, your keys, your repository"],
];

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-paper">
        <div className="container-x flex h-14 items-center justify-between gap-4">
          <a href="#top" className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold text-ink">AI Workflow Automation Studio</span>
            <span className="block truncate text-xs text-muted">by Kenneth Sabangan</span>
          </a>
          <nav aria-label="Main" className="flex shrink-0 items-center gap-6 text-sm text-body">
            <a className="hidden hover:text-ink md:inline" href="#studio">
              Studio
            </a>
            <a className="hidden hover:text-ink md:inline" href="#code">
              How it works
            </a>
            <a className="hidden hover:text-ink md:inline" href="#your-build">
              Your build
            </a>
            <a href={`mailto:${EMAIL}`} className="btn-secondary px-3 py-1.5">
              Email Kenneth
            </a>
          </nav>
        </div>
      </header>

      <main id="top">
        <section id="studio" className="container-x scroll-mt-14 pt-7 pb-16 sm:pb-20">
          <div className="mb-5 max-w-3xl">
            <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-balance text-ink sm:text-4xl">Run the automation before you pay for one</h1>
            <p className="mt-2 text-base leading-relaxed text-pretty text-body">Pick a workflow, change the data that triggers it and watch each step handle it.</p>
          </div>
          <Studio />
        </section>

        <section id="code" className="scroll-mt-14 border-t border-line bg-panel py-16 sm:py-20">
          <div className="container-x grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold tracking-tight text-balance text-ink sm:text-3xl">Every step is a small function you can read</h2>
              <p className="mt-3 leading-relaxed text-pretty text-body">A step takes the payload and earlier outputs, then returns its own input, output and log lines. That is what you see in the inspector, and what I would hand over to your team.</p>
              <dl className="mt-8 divide-y divide-line border-y border-line">
                {[
                  ["AI decides, code checks", "The model reads and scores. Plain rules do the math and hold anything that doesn't add up."],
                  ["People keep the final say", "Large bills and replies to unhappy customers wait for a person."],
                  ["Safe to run twice", "Records are keyed by email or document number, so a repeated webhook won't create a duplicate."],
                ].map(([t, d]) => (
                  <div key={t} className="py-4">
                    <dt className="font-medium text-ink">{t}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-body">{d}</dd>
                  </div>
                ))}
              </dl>
              <h3 className="mt-8 font-medium text-ink">Call it like a webhook</h3>
              <pre tabIndex={0} aria-label="Example request" className="mt-2 rounded-lg border border-line bg-paper p-4 font-mono text-[12px] leading-relaxed whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">
                {`curl -X POST \\\n  https://kenneth-ai-workflow.vercel.app/api/workflows/support-triage \\\n  -H 'content-type: application/json' \\\n  -d '{"customer":"Ana","body":"How do I export a report?"}'`}
              </pre>
            </div>
            <CodeBlock code={STEP_SNIPPET} filename="lib/workflows/support.ts" />
          </div>
        </section>

        <section id="your-build" className="scroll-mt-14 border-t border-line py-16 sm:py-20">
          <div className="container-x">
            <h2 className="max-w-2xl text-2xl font-semibold tracking-tight text-balance text-ink sm:text-3xl">What changes when it runs your business</h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-pretty text-body">The step logic on this page is real. The outside services are simulated so anyone can try it. A client build swaps those for the tools you already pay for.</p>
            <div role="table" aria-label="Demo compared with a client build" className="card mt-8 overflow-hidden text-sm">
              <div role="row" className="hidden bg-sunk font-medium text-ink sm:grid sm:grid-cols-[160px_1fr_1fr]">
                <span role="columnheader" className="px-5 py-3">Part</span>
                <span role="columnheader" className="px-5 py-3">In this demo</span>
                <span role="columnheader" className="px-5 py-3">In your build</span>
              </div>
              {BUILD_ROWS.map(([part, demo, build]) => (
                <div role="row" key={part} className="grid gap-1 border-t border-line p-4 first:border-t-0 sm:grid-cols-[160px_1fr_1fr] sm:gap-0 sm:p-0">
                  <span role="rowheader" className="font-medium text-ink sm:px-5 sm:py-3.5">{part}</span>
                  <span role="cell" className="text-muted sm:px-5 sm:py-3.5">
                    <span className="sm:hidden">Demo: </span>
                    {demo}
                  </span>
                  <span role="cell" className="text-ink sm:px-5 sm:py-3.5">
                    <span className="sm:hidden">Yours: </span>
                    {build}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" className="scroll-mt-14 border-t border-line bg-panel py-16 sm:py-20">
          <div className="container-x flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-balance text-ink sm:text-3xl">Which task does your team repeat every day?</h2>
              <p className="mt-3 leading-relaxed text-pretty text-body">
                I&apos;m Kenneth Sabangan, founder of ScaleSolving LLC. I build custom AI automations and internal tools. Send me the steps your team follows today, and I&apos;ll tell you which ones are worth automating.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
              <a href={`mailto:${EMAIL}`} className="btn-primary">
                <Icons.email className="size-4" /> {EMAIL}
              </a>
              <a href={REPO} target="_blank" rel="noreferrer" className="btn-secondary">
                <Icons.code className="size-4" /> View the source
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="container-x flex flex-col gap-2 py-6 text-sm text-muted sm:flex-row sm:justify-between">
          <p>Built by Kenneth Sabangan</p>
          <p>All companies, people and records here are fictional.</p>
        </div>
      </footer>
    </>
  );
}
