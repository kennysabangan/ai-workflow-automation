# AI Lead-Qualification Agent

**Custom-coded AI automation that replaces or extends n8n / Make / Zapier flows: integrates your CRM, email, calendar and Slack via APIs.**

A new lead arrives through a form or webhook. An LLM (Claude or OpenAI, with a mock mode when no key is set) scores and qualifies it, then calls typed tools to update the CRM, send a personalized follow-up email, book a calendar slot and post a Slack alert. When the model isn't confident, the agent pauses for a person to approve or reject before anything reaches the customer.

**Live demo (planned):** [kenneth-ai-workflow.vercel.app](https://kenneth-ai-workflow.vercel.app)

Built by [Kenneth Sabangan](https://github.com/kennysabangan), founder of ScaleSolving LLC (AI automation agency). Coding since 2020 (6+ years).
The sample client (*Larkspur Home Services*) and every lead, person and URL in the demo are fictional.

![Desktop screenshot at 1440px](docs/desktop-1440.png)

## Features

- **Webhook intake**: `POST /api/agent` accepts a lead from any form, CRM or automation tool. The demo UI posts to it too.
- **LLM qualification**: a 1–99 score, Hot / Warm / Nurture tier, a confidence value and the points each signal added.
- **Tool calling**: six typed tools: `record_qualification`, `update_crm_record`, `book_calendar_slot`, `send_followup_email`, `post_slack_alert` and `request_human_review`.
- **Human-in-the-loop**: leads scored below 0.7 confidence pause for approval. The guardrail is enforced in code: customer-facing tools are blocked until a person has reviewed the lead.
- **Live run log**: a timeline of every LLM decision and tool call, with latency, the total run time, and the input/output JSON for each call.
- **Results panels**: the qualification card, a CRM pipeline table (shown as cards on mobile), the sent email, the held calendar slot and the Slack alert.
- **Three sample leads** (clear Hot lead, mixed signals that need review, out-of-area price shopper), editable fields, and "Run again with another lead".
- **Zero required env vars**: with no API key, a deterministic mock planner makes the same kinds of tool calls a real model would. Set `ANTHROPIC_API_KEY` and Claude plans the calls instead.
- Light theme, responsive from 375px with no horizontal scrolling, and it respects `prefers-reduced-motion`.

<p align="center">
  <img src="docs/approval-step.png" alt="Run log paused for human approval" width="520">
  &nbsp;
  <img src="docs/mobile-375.png" alt="Mobile screenshot at 375px" width="200">
</p>

## How it works

```
lib/agent/tools.ts           Typed tool definitions: JSON Schema for the model + TypeScript handler
lib/agent/runtime.ts         Agent loop: planner → tool calls → results → repeat; approval pause + guardrail
lib/agent/claude-planner.ts  Live planner using the Anthropic Messages API with tool use (server only)
lib/agent/mock-planner.ts    Deterministic planner used when no API key is configured
lib/leads.ts                 Lead types, sample leads and the rule-based scoring used in mock mode
app/api/agent/route.ts       Webhook endpoint: { lead } starts a run, { lead, resume } continues after review
components/AgentDemo.tsx     Form, live run log, approval card and results panels
```

A tool definition looks like this:

```ts
export const bookCalendarSlot = defineTool<BookSlotInput, BookingResult>({
  name: "book_calendar_slot",
  description: "Hold the first open slot on the team calendar for this lead ...",
  input_schema: {
    type: "object",
    properties: {
      email: { type: "string" },
      event_type: { type: "string", enum: ["onsite-walkthrough-60", "design-consult-30", "quick-call-15"] },
      earliest: { type: "string", enum: ["today", "this_week", "next_week"] },
    },
    required: ["email", "event_type", "earliest"],
    additionalProperties: false,
  },
  requiresApproval: true,
  run: (input, ctx) => calendar.holdSlot(input, ctx.now),
});
```

The integrations in this demo are mocked. In a client project, each `run` calls the real API (HubSpot or GoHighLevel, Gmail or Outlook, Google Calendar or Calendly, Slack). The planner is an interface, so you can switch Claude for OpenAI without touching the tools.

## Upwork-style use cases

- **Inbound lead qualification**: score form, chat and ad leads in seconds, book hot ones with sales, and nurture the rest.
- **Replace a fragile Zapier or Make flow**: turn a 30-step zap that keeps breaking into typed, tested code with retries and logs.
- **Add an AI step to an n8n workflow**: keep n8n for orchestration and call this agent's endpoint where you need judgement (scoring, drafting replies).
- **GoHighLevel appointment setter**: qualify new contacts, move opportunities between stages and offer calendar slots by SMS or email.
- **Human-in-the-loop approvals**: let AI draft and decide, but pause for a manager in Slack before anything risky goes out.
- **Real-estate or clinic intake**: triage inquiries by budget, location and urgency, assign the right agent or provider, and confirm a viewing or appointment.

## Tech stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS v4
- `@anthropic-ai/sdk` for the optional live planner (server-side only)
- Licensed Unsplash photos stored in `/public/images`
- Deploys to Vercel with no configuration

## Local setup

Requires Node.js 20 or newer.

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

Open http://localhost:3000. The demo runs in mock mode out of the box.

To let Claude plan the tool calls, copy `.env.example` to `.env.local` and set `ANTHROPIC_API_KEY` (optionally `ANTHROPIC_MODEL`).

Try the webhook directly:

```bash
curl -s -X POST http://localhost:3000/api/agent -H 'content-type: application/json' -d '{"lead":{"name":"Sam Ortega","email":"sam.o@mail.example","phone":"","company":"","zip":"76501","service":"Outlet / small repair","budget":"Under $1k","timeline":"Just researching","message":"how much to add an outlet?"}}'
```

Production build:

```bash
npm run build && npm start
```

## Deploy

Import the repository into Vercel. No environment variables are required. You can add `ANTHROPIC_API_KEY` in Project Settings to switch from the mock planner to live Claude tool calling.

## Contact

hello@scalesolving.com
