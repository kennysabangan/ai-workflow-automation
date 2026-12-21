# AI Workflow Automation Studio

Four business automations you can run in the browser. Change the data that triggers them, press run, and read the input and output of every step.

**Live demo: [kenneth-ai-workflow.vercel.app](https://kenneth-ai-workflow.vercel.app)**

Built by [Kenneth Sabangan](https://github.com/kennysabangan), founder of ScaleSolving LLC.

![The studio after a completed lead-qualification run](docs/screenshot-desktop.jpg)

## The problem

Teams lose hours to work that follows the same steps every time: copying a form fill into the CRM, retyping an invoice, sorting the support inbox, setting up a new client. No-code tools handle the simple version, then get hard to test and debug once there are exceptions, approvals and AI steps.

## The solution

Each workflow here is a list of small, typed TypeScript steps. AI handles the reading and judgement. Plain code handles the math, the limits and the routing. A person approves anything risky. Every step records its input, output, timing and token use, so when something goes wrong you can see where.

## Try these

| Workflow | Steps | Worth trying |
| --- | --- | --- |
| **Lead qualification** | Webhook → company research → AI ICP scoring → HubSpot → Slack alert | Load *Poor fit*: no deal is opened and the alert is skipped |
| **Invoice processing** | Email → AI line-item parser → validation rules → QuickBooks/Xero draft → approval | Load *Total is wrong*: the rules catch it and the run waits for you |
| **Support triage** | New ticket → intent and sentiment → KB lookup → draft reply → priority routing | Change `plan` to `enterprise` and watch the priority move |
| **Client onboarding** | Stripe payment → workspace → welcome sequence → kickoff | Load *Payment failed*: nothing gets provisioned |

You can also:

- Click any step to inspect its input and output JSON.
- Edit the trigger payload and run it again. Invalid JSON is caught before the run starts.
- Follow the execution log as each step finishes.
- Adjust volume, handling time and staff cost to estimate hours saved, error reduction and model cost.

<p align="center">
  <img src="docs/screenshot-mobile.jpg" alt="The studio on a phone, with the pipeline as vertical cards" width="300">
</p>

## What is real and what is simulated

| Part | In this demo | In a client build |
| --- | --- | --- |
| Step logic, validation, branching, approvals | Real code, run against your payload | Same structure, your rules |
| HubSpot, Slack, QuickBooks, Stripe and other services | Simulated, no accounts are contacted | Direct API integrations |
| AI steps in the studio | Deterministic rules, so runs are repeatable | An LLM with schema-checked output |
| Latency | Simulated at typical API speeds | Measured |
| Tokens and cost | Estimated from payload size, at $3 in and $15 out per million tokens | Reported by the model provider |
| ROI figures | Adjustable assumptions, not client results | Based on your volumes |

All companies, people and records are fictional.

## Architecture

```mermaid
flowchart LR
  P[Trigger payload] --> E[executeStep]
  D[Step definitions] --> E
  E --> R[Step record: input, output, ms, tokens, log]
  R --> C{Status}
  C -->|success or skipped| N[Next step]
  N --> E
  C -->|waiting| H[Person approves or rejects]
  H --> E
  C -->|failed| X[Run stops with a reason]
```

The browser studio and the API route run the same engine.

```
lib/workflows/types.ts             Step, workflow and run record types
lib/workflows/engine.ts            executeStep, runWorkflow, validation and token estimates
lib/workflows/lead.ts              One file per workflow: steps, sample payloads, ROI defaults
lib/workflows/invoice.ts
lib/workflows/support.ts
lib/workflows/onboarding.ts
components/studio/Studio.tsx       Runner, payload editor, inspector and log
components/studio/Pipeline.tsx     Connected step cards
components/studio/RoiSummary.tsx   Savings estimate
app/api/workflows/[id]/route.ts    POST a payload, get the full run back
app/api/agent/route.ts             Lead agent with tool calling and optional live Claude
```

To add a workflow, export a `Workflow` from a new file in `lib/workflows` and add it to `lib/workflows/index.ts`.

## API

Run any workflow over HTTP. The ids are `lead-qualification`, `invoice-to-accounting`, `support-triage` and `client-onboarding`.

```bash
curl -X POST https://kenneth-ai-workflow.vercel.app/api/workflows/support-triage \
  -H 'content-type: application/json' \
  -d '{"customer":"Ana","body":"How do I export a report?"}'
```

The response holds the run status, total duration, tokens and a record for each step. A failed run returns `422` with the reason. When a run returns `waiting_approval`, send the payload again with `?decision=approve` or `?decision=reject`.

`POST /api/agent` is a separate tool-calling lead agent. It uses a deterministic planner by default and Claude when `ANTHROPIC_API_KEY` is set.

## Tech stack

- Next.js 16 (App Router), React 19 and TypeScript
- Tailwind CSS 4
- `@anthropic-ai/sdk` for the optional live agent, server side only
- Hosted on Vercel

## Local setup

Requires Node.js 20.9 or newer.

```bash
git clone https://github.com/kennysabangan/ai-workflow-automation.git
```

```bash
cd ai-workflow-automation
```

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. No environment variables are needed. To try the live agent endpoint, copy `.env.example` to `.env.local` and set `ANTHROPIC_API_KEY`.

Check a change before pushing:

```bash
npm run lint
```

```bash
npm run build
```

## Contact

Have a process your team repeats every day? Email hello@scalesolving.com.
