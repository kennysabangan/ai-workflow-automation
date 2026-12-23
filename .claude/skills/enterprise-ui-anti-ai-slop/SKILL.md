---
name: enterprise-ui-anti-ai-slop
description: Enterprise UI rules that keep this app from looking AI-generated. Bans, colors, type and interaction standards. Read before writing or reviewing any UI code or copy.
---

# Enterprise UI (Anti-AI-Slop)

- **Zero Tolerance Bans:**
  - Never use warm cream/beige paper (`#fbfaf7`, `#e9e6df`) + Newsreader serif + ochre/terracotta/emerald ("Claude default").
  - Never use neon borders, glowing halos, decorative gradient blobs, gradient text, or dark sections.
  - Never ship generic `sidebar + 4 identical stat cards + chart + table`, nested cards inside cards, or walls of identical icon+heading+text bento grids.
  - No decorative `~/` or eyebrow mini-labels above every heading, no colored left-border card stripes, no `01 / 02 / 03` numbering, no `A · B · C` metadata strings, no `→` / `↗` / `↓` arrows on every button, no emoji icons (`🔒`), no `"Simulated"` dev badges or fake confidence walls.
  - No invented stat deltas without named comparison periods, no "John Doe" placeholder copy, no fake toast-only buttons.
- **Enterprise System:** Crisp `#FFFFFF` canvas, quiet `#F7F8F9` secondary surface, `1px #E5E7EB` hairlines, primary ink `#111827`, secondary `#4B5563` (passes 4.5:1 AA), muted `#6B7280`, one restrained accent color, Inter sans-serif with `tabular-nums`, real accessible interactive states.

## Standing rules

- Strictly **light mode only** (remove any dark sections, dark theme toggles, dark `prefers-color-scheme` rules).
- **Real photos and real screenshots only** — zero illustrations, zero broken images.
- **Zero horizontal scroll** at `1280×800` and `390×844` across every route and interactive state.
- Public name is ALWAYS **Kenneth Sabangan** (never "Kenny"). Company: **ScaleSolving LLC**.
- Zero ScaleSolving client names, private client code, secrets, API keys, or personal emails (only `hello@scalesolving.com`).
- **Never link to private GitHub repos** (visitors get 404). Specifically, `saas-analytics-dashboard` and `salesforce-scraper` are private — link their live Vercel URLs only, never their GitHub URLs.
- `npm run build` and `npm run lint` must pass cleanly with zero errors.
