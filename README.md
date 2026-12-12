# AI Lead-Intake Workflow Demo

**An interactive demo that runs a lead from a web form to a booked call, step by step: AI scoring, enrichment, CRM routing, a personal follow-up email, a Slack alert and a booking link.**

**Live demo (planned):** [kenneth-ai-workflow.vercel.app](https://kenneth-ai-workflow.vercel.app)

Built by [Kenneth Sabangan](https://github.com/kennysabangan), founder of ScaleSolving LLC (AI automation agency). Coding since 2020 (6+ years).
The sample client, *Larkspur Home Services*, and every lead, person and URL in the demo are fictional.

![Desktop screenshot at 1440px](docs/desktop-1440.png)

## Features

- **Sample lead form**: three preset leads (property manager, homeowner, price shopper), or type your own.
- **Animated 7-step pipeline**: Capture → AI qualification → Enrichment → Route to CRM → Draft follow-up → Notify team → Send booking link.
- **Node inspector**: click any step to see the exact **input and output JSON** it handled.
- **Run timing**: a live total timer plus per-step latency in milliseconds.
- **AI score with reasoning**: a 1–99 score, a Hot / Warm / Nurture tier, and the points each signal added.
- **Mock CRM**: a pipeline table that gets the new contact and deal, owner and stage. It shows as cards on mobile.
- **Generated outputs**: a personalized email draft, a Slack-style team notification, and the booking link with an SMS preview.
- **"Run again with another lead"**: cycles through the three presets.
- **Tool mapping**: shows how each step maps to n8n, Make, Zapier, OpenAI / Claude, HubSpot and GoHighLevel.
- **Zero required env vars**: logic is deterministic by default. If `ANTHROPIC_API_KEY` is set, the qualification step uses a live Claude model. If that call fails, it falls back to the rules engine.
- Light theme, responsive from 375px up with no horizontal scrolling, and it respects `prefers-reduced-motion`.

<p align="center"><img src="docs/mobile-390.png" alt="Mobile screenshot at 390px" width="300"></p>

## Tech stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS v4
- `@anthropic-ai/sdk` (optional, server-side only, in `app/api/qualify/route.ts`)
- Licensed Unsplash photos stored in `/public/images`
- Deploys to Vercel with no configuration

## Project structure

```
app/page.tsx               Landing page (hero, demo, how it works, tools, about)
app/api/qualify/route.ts   Optional live-AI scoring with deterministic fallback
components/WorkflowDemo.tsx Form, pipeline animation, inspector and outputs
lib/workflow.ts            Pure, deterministic workflow logic and sample data
```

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

Open http://localhost:3000.

Optional: to score leads with a live model, copy `.env.example` to `.env.local` and set `ANTHROPIC_API_KEY`. Without a key, the demo runs in deterministic mode.

Production build:

```bash
npm run build && npm start
```

## Deploy

Import the repository into Vercel. No environment variables are needed. You can add `ANTHROPIC_API_KEY` in Project Settings to turn on live AI scoring.

## Contact

hello@scalesolving.com
