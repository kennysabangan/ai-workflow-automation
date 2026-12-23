<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Before any UI or UX work

Read these skills in `.claude/skills/` first, in this order. When they disagree, the earlier one wins.

1. `enterprise-ui-anti-ai-slop/SKILL.md`: colors, bans, copy and standing rules for this app.
2. `ui-ux-screen-map-audit/SKILL.md`: how to capture and check every screen. Update `docs/SCREEN_MAP.md` when a route or state changes.
3. `impeccable/SKILL.md`, with `reference/operate.md` and `reference/craft-floor.md`. Only these files are installed, so skip its launcher commands and its links to other references.
4. `antislop-ui/SKILL.md`, together with `antislop-ui/antislop.md`.
5. `shadcn/SKILL.md` and `shadcn/rules/`. This app does not use shadcn/ui components, so apply its composition, form and accessibility rules only.
