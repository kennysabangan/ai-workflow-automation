---
name: ui-ux-screen-map-audit
description: Full screen map audit. Enumerate every route and interactive state, capture each at 1280x800 and 390x844 with Playwright against a production build, inspect every screenshot with the 9-pass human-eye audit, fix, re-capture and record it in docs/SCREEN_MAP.md. Use before and after any UI or UX change.
---

# UI/UX Full Screen Map Audit

1. Enumerate EVERY route and interactive state from `app/`/`pages/`, navigation/footer links, `sitemap.xml`, modals, drawers, mobile nav menu, dropdowns, tabs, filters, empty/loading/error states, and confirmation screens.
2. Build `docs/SCREEN_MAP.md` containing:
   - A `mermaid` flowchart of user paths and transitions (entry -> core workflow -> conversion/action -> confirmation).
   - A complete table listing: route/state, primary decision/CTA, desktop screenshot path (`1280×800`), mobile screenshot path (`390×844`), status (`PASS` / `NEEDS FIX` / `FIXED`), and specific defects found + fixed.
3. Capture with Playwright against a REAL production build (`npm run build && npm run start` on localhost or the live preview URL — never mock HTML):
   - Full-page AND above-the-fold PNGs/JPGs at **`1280×800`** (desktop) and **`390×844`** (mobile) for EVERY route and key interactive state, saved under `docs/screen-map/`.
   - Assert zero console/page errors, zero broken images (`naturalWidth === 0`), zero failed asset requests, `document.documentElement.scrollWidth <= window.innerWidth` on every viewport/state, unclipped mobile headers, and no unreadable sub-11px text.
4. Inspect EVERY captured screenshot directly with the 9-Pass Human-Eye Audit:
   1. Spacing (4px grid, breathing room, balanced rhythm)
   2. Color (crisp light-mode neutral canvas `#FFFFFF`/`#F7F8F9`, single restrained brand accent, AA contrast, zero warm-cream Claude default / dark navy / neon filler)
   3. Icons (consistent `lucide-react` 16–18px `1.5` stroke; zero emoji UI icons, zero sparkle/magic/robot icons)
   4. Copy (plain, concise business English; zero dev jargon, zero AI clichés)
   5. Typography (clean sans-serif hierarchy, `tabular-nums` on every metric/price/date/count, zero cut-off/overlapping/orphan headings)
   6. Layout (zero horizontal scroll at 1280×800 and 390×844, crisp alignment, clear value + CTA above the fold on both viewports)
   7. Details (`1px` hairline borders, unclipped dropdowns/drawers, visible focus rings, 44px+ mobile tap targets)
   8. Visuals (real verified photos/screenshots only, zero illustrations, clean titled charts)
   9. Motion (calm 150–250ms state transitions, `prefers-reduced-motion` respected, no `transition-all` spam, no looping pulse, no bouncy `hover:scale`)
5. Fix every defect found in priority order (broken flows / clipping / overflow / dark blocks / weak mobile CTAs -> spacing, hierarchy, polish), re-build, re-capture EVERY updated screen, and re-verify before opening the PR.

## In this repo

Run the capture against a production build. It writes `docs/screen-map/` and `docs/screen-map/report.json`, and exits with an error if any check fails.

```bash
npm run build && npm run start
```

```bash
node scripts/screen-map.mjs
```

The script needs Playwright with Chromium available to `require("playwright")`. It is not a project dependency. Add a new route or state to `STATES` in the script and to the table in `docs/SCREEN_MAP.md`.
