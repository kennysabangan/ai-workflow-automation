# Screen map

Every route and state of FlowZap, captured from a production build (`npm run build && npm run start`) with `node scripts/screen-map.mjs`.

| | |
| --- | --- |
| Routes | 9: Home, Zaps, Zap Editor, Zap runs, Run details, Templates, Apps, shared link, page not found |
| Views and states | 48 |
| Views checked | 95 (desktop 1280×800 and mobile 390×844) |
| Screenshots | 190 (above the fold and full page) |
| Automatic checks before | 81 of 93 views had problems: 186 contrast failures, 444 tap targets under 44px |
| Automatic checks after | 0 of 95 views have problems |

The app lives on one page and switches views with the part of the address after `#`. There is no `sitemap.xml`. `/api/agent` and `/api/workflows/[id]` have no screen and the app does not use them.

## User paths

```mermaid
flowchart TD
  start([Visitor]) --> home[Home]
  start -->|shared link| shared{Link works?}
  start -->|wrong address| missing[Page not found]
  missing --> home
  shared -->|yes| editor
  shared -->|no| zaps

  home --> zaps[Zaps]
  home --> templates[Templates]
  home -->|Create Zap| blank[Blank Zap]
  menu[Side menu, drawer on mobile] --> home & zaps & runs & templates & apps
  menu -->|Get in touch| email([Email])

  zaps --> editor[Zap Editor]
  zaps -->|switch, rename, duplicate, delete| toast[Confirmation, Undo for delete]
  templates -->|Use template| editor
  apps[Apps] -->|Use in a Zap| editor
  blank --> picker[App picker] --> event[Choose an event] --> panel

  editor -->|select a step| panel[Step settings: Setup, Configure, Test]
  panel --> editor
  editor -->|add a step| picker
  editor -->|Share| share[Share dialog] --> copied([Link copied])
  editor -->|Test Zap| running[Steps run one by one] --> done([Test finished])
  done -->|See details| run[Run details]
  runs[Zap runs] --> run
  run -->|Open this Zap| editor
```

## Views

"Found before" is the number of automatic check failures on `main`, desktop and mobile together. Every existing view also had the shared fixes listed below.

| View or state | Main action | Desktop | Mobile | Status | Found and fixed | Found before |
| --- | --- | --- | --- | --- | --- | --- |
| Home `#/home` | Create Zap, or open a Zap | [Fold](screen-map/home-desktop-fold.jpg) [Full](screen-map/home-desktop-full.jpg) | [Fold](screen-map/home-mobile-fold.jpg) [Full](screen-map/home-mobile-full.jpg) | FIXED | Three stat cards pushed the Zap list down and one repeated the subtitle: now one strip. No main button on mobile: added Create Zap. Page name shown twice: removed the extra bar. | 25 |
| Home, Zap options menu | Rename, duplicate, turn off or delete | [Fold](screen-map/home-zap-menu-desktop-fold.jpg) [Full](screen-map/home-zap-menu-desktop-full.jpg) | [Fold](screen-map/home-zap-menu-mobile-fold.jpg) [Full](screen-map/home-zap-menu-mobile-full.jpg) | FIXED | Menu rows were under 44px on mobile. | 4 |
| Home, Zap switched off | Switch it back on | [Fold](screen-map/home-zap-switched-off-desktop-fold.jpg) [Full](screen-map/home-zap-switched-off-desktop-full.jpg) | [Fold](screen-map/home-zap-switched-off-mobile-fold.jpg) [Full](screen-map/home-zap-switched-off-mobile-full.jpg) | FIXED | The off switch was too pale to see (1.8:1). | 25 |
| Home, rename dialog | Save name | [Fold](screen-map/home-rename-dialog-desktop-fold.jpg) [Full](screen-map/home-rename-dialog-desktop-full.jpg) | [Fold](screen-map/home-rename-dialog-mobile-fold.jpg) [Full](screen-map/home-rename-dialog-mobile-full.jpg) | FIXED | Only a thin border marked the focused field: added a ring. | 6 |
| Home, Zap deleted | Undo | [Fold](screen-map/home-delete-undo-desktop-fold.jpg) [Full](screen-map/home-delete-undo-desktop-full.jpg) | [Fold](screen-map/home-delete-undo-mobile-fold.jpg) [Full](screen-map/home-delete-undo-mobile-full.jpg) | FIXED | Undo was a 20px target. | 24 |
| Mobile menu | Pick a page or Create Zap | Mobile only | [Fold](screen-map/mobile-menu-mobile-fold.jpg) [Full](screen-map/mobile-menu-mobile-full.jpg) | FIXED | Links were 36px tall. The email link was 16px: replaced with a Get in touch button. | 10 |
| Zaps `#/zaps` | Open a Zap | [Fold](screen-map/zaps-desktop-fold.jpg) [Full](screen-map/zaps-desktop-full.jpg) | [Fold](screen-map/zaps-mobile-fold.jpg) [Full](screen-map/zaps-mobile-full.jpg) | FIXED | "A · B" text strings and arrow glyphs in Zap names: rewritten in plain words. | 22 |
| Zaps, Off filter | Switch a Zap on | [Fold](screen-map/zaps-filter-off-desktop-fold.jpg) [Full](screen-map/zaps-filter-off-desktop-full.jpg) | [Fold](screen-map/zaps-filter-off-mobile-fold.jpg) [Full](screen-map/zaps-filter-off-mobile-full.jpg) | FIXED | Filter buttons were 36px on mobile. | 14 |
| Zaps, search results | Open a Zap | [Fold](screen-map/zaps-search-desktop-fold.jpg) [Full](screen-map/zaps-search-desktop-full.jpg) | [Fold](screen-map/zaps-search-mobile-fold.jpg) [Full](screen-map/zaps-search-mobile-full.jpg) | FIXED | Browser-blue clear icon: now neutral. | 14 |
| Zaps, no results | Clear search | [Fold](screen-map/zaps-search-empty-desktop-fold.jpg) [Full](screen-map/zaps-search-empty-desktop-full.jpg) | [Fold](screen-map/zaps-search-empty-mobile-fold.jpg) [Full](screen-map/zaps-search-empty-mobile-full.jpg) | FIXED | No way out of the empty state: added Clear search. | 10 |
| Zaps, sorted by runs | Open a Zap | [Fold](screen-map/zaps-sorted-by-runs-desktop-fold.jpg) [Full](screen-map/zaps-sorted-by-runs-desktop-full.jpg) | [Fold](screen-map/zaps-sorted-by-runs-mobile-fold.jpg) [Full](screen-map/zaps-sorted-by-runs-mobile-full.jpg) | FIXED | Sort label was cut off on mobile. | 22 |
| Zaps, link to a Zap that is gone | Open another Zap | [Fold](screen-map/zaps-missing-zap-desktop-fold.jpg) [Full](screen-map/zaps-missing-zap-desktop-full.jpg) | [Fold](screen-map/zaps-missing-zap-mobile-fold.jpg) [Full](screen-map/zaps-missing-zap-mobile-full.jpg) | FIXED | Showed the list with no explanation: added a message. | 22 |
| Zap Editor `#/zaps/:id` | Test Zap | [Fold](screen-map/editor-desktop-fold.jpg) [Full](screen-map/editor-desktop-full.jpg) | [Fold](screen-map/editor-mobile-fold.jpg) [Full](screen-map/editor-mobile-full.jpg) | FIXED | Title was cut off on mobile. Step labels failed contrast (3.2:1). | 25 |
| Editor, renaming | Type a name, press Enter | [Fold](screen-map/editor-rename-desktop-fold.jpg) [Full](screen-map/editor-rename-desktop-full.jpg) | [Fold](screen-map/editor-rename-mobile-fold.jpg) [Full](screen-map/editor-rename-mobile-full.jpg) | FIXED | Focus ring added. | 25 |
| Editor, new blank Zap | Choose what starts the Zap | [Fold](screen-map/editor-blank-zap-desktop-fold.jpg) [Full](screen-map/editor-blank-zap-desktop-full.jpg) | [Fold](screen-map/editor-blank-zap-mobile-fold.jpg) [Full](screen-map/editor-blank-zap-mobile-full.jpg) | FIXED | Step menu was a 32px target in the card corner. | 16 |
| Editor, switch blocked | Choose an app for every step | [Fold](screen-map/editor-blank-switch-blocked-desktop-fold.jpg) [Full](screen-map/editor-blank-switch-blocked-desktop-full.jpg) | [Fold](screen-map/editor-blank-switch-blocked-mobile-fold.jpg) [Full](screen-map/editor-blank-switch-blocked-mobile-full.jpg) | FIXED | Message left a single word on its last line. | 17 |
| App picker, trigger | Choose an app | [Fold](screen-map/editor-pick-trigger-desktop-fold.jpg) [Full](screen-map/editor-pick-trigger-desktop-full.jpg) | [Fold](screen-map/editor-pick-trigger-mobile-fold.jpg) [Full](screen-map/editor-pick-trigger-mobile-full.jpg) | FIXED | Close button was 32px. | 2 |
| App picker, action | Choose an app | [Fold](screen-map/editor-pick-action-desktop-fold.jpg) [Full](screen-map/editor-pick-action-desktop-full.jpg) | [Fold](screen-map/editor-pick-action-mobile-fold.jpg) [Full](screen-map/editor-pick-action-mobile-full.jpg) | FIXED | Close button was 32px. | 2 |
| App picker, choose an event | Choose an event | [Fold](screen-map/editor-pick-event-desktop-fold.jpg) [Full](screen-map/editor-pick-event-desktop-full.jpg) | [Fold](screen-map/editor-pick-event-mobile-fold.jpg) [Full](screen-map/editor-pick-event-mobile-full.jpg) | FIXED | "All apps" was a 20px target. | 2 |
| App picker, no results | Clear search | [Fold](screen-map/editor-pick-empty-desktop-fold.jpg) [Full](screen-map/editor-pick-empty-desktop-full.jpg) | [Fold](screen-map/editor-pick-empty-mobile-fold.jpg) [Full](screen-map/editor-pick-empty-mobile-full.jpg) | FIXED | No way out of the empty state: added Clear search. | 2 |
| Editor, step options menu | Turn off, change, duplicate or delete | [Fold](screen-map/editor-step-menu-desktop-fold.jpg) [Full](screen-map/editor-step-menu-desktop-full.jpg) | [Fold](screen-map/editor-step-menu-mobile-fold.jpg) [Full](screen-map/editor-step-menu-mobile-full.jpg) | FIXED | Menu rows were under 44px on mobile. | 4 |
| Editor, step turned off | Turn it back on | [Fold](screen-map/editor-step-off-desktop-fold.jpg) [Full](screen-map/editor-step-off-desktop-full.jpg) | [Fold](screen-map/editor-step-off-mobile-fold.jpg) [Full](screen-map/editor-step-off-mobile-full.jpg) | FIXED | Half-transparent text failed contrast: now readable grey. | 29 |
| Step settings, Setup | Continue | [Fold](screen-map/step-setup-desktop-fold.jpg) [Full](screen-map/step-setup-desktop-full.jpg) | [Fold](screen-map/step-setup-mobile-fold.jpg) [Full](screen-map/step-setup-mobile-full.jpg) | FIXED | Long step titles were cut off: now two lines. | 18 |
| Step settings, Configure | Continue | [Fold](screen-map/step-configure-desktop-fold.jpg) [Full](screen-map/step-configure-desktop-full.jpg) | [Fold](screen-map/step-configure-mobile-fold.jpg) [Full](screen-map/step-configure-mobile-full.jpg) | FIXED | Insert buttons were 26px tall on mobile. | 28 |
| Step settings, sample data | Edit the sample, Continue | [Fold](screen-map/step-configure-sample-desktop-fold.jpg) [Full](screen-map/step-configure-sample-desktop-full.jpg) | [Fold](screen-map/step-configure-sample-mobile-fold.jpg) [Full](screen-map/step-configure-sample-mobile-full.jpg) | FIXED | Fields were 42px on mobile. | 18 |
| Step settings, insert menu | Pick a value | [Fold](screen-map/step-insert-data-desktop-fold.jpg) [Full](screen-map/step-insert-data-desktop-full.jpg) | [Fold](screen-map/step-insert-data-mobile-fold.jpg) [Full](screen-map/step-insert-data-mobile-full.jpg) | FIXED | Insert button was 32px. | 8 |
| Step settings, Test | Test step | [Fold](screen-map/step-test-desktop-fold.jpg) [Full](screen-map/step-test-desktop-full.jpg) | [Fold](screen-map/step-test-mobile-fold.jpg) [Full](screen-map/step-test-mobile-full.jpg) | FIXED | Color and tap targets only. | 17 |
| Step settings, testing | Wait for the result | [Fold](screen-map/step-test-running-desktop-fold.jpg) [Full](screen-map/step-test-running-desktop-full.jpg) | [Fold](screen-map/step-test-running-mobile-fold.jpg) [Full](screen-map/step-test-running-mobile-full.jpg) | FIXED | Color and tap targets only. | 16 |
| Step settings, test result | Continue | [Fold](screen-map/step-test-done-desktop-fold.jpg) [Full](screen-map/step-test-done-desktop-full.jpg) | [Fold](screen-map/step-test-done-mobile-fold.jpg) [Full](screen-map/step-test-done-mobile-full.jpg) | FIXED | Result left a single word on its last line. | 17 |
| Editor, test running | Wait for the result | [Fold](screen-map/zap-test-running-desktop-fold.jpg) [Full](screen-map/zap-test-running-desktop-full.jpg) | [Fold](screen-map/zap-test-running-mobile-fold.jpg) [Full](screen-map/zap-test-running-mobile-full.jpg) | FIXED | Glow around the running step: removed. | 14 |
| Editor, test finished | See details or Run again | [Fold](screen-map/zap-test-done-desktop-fold.jpg) [Full](screen-map/zap-test-done-desktop-full.jpg) | [Fold](screen-map/zap-test-done-mobile-fold.jpg) [Full](screen-map/zap-test-done-mobile-full.jpg) | FIXED | "✓" text glyph replaced with a real icon. Bouncy check animation removed. | 25 |
| Share dialog | Copy link | [Fold](screen-map/share-dialog-desktop-fold.jpg) [Full](screen-map/share-dialog-desktop-full.jpg) | [Fold](screen-map/share-dialog-mobile-fold.jpg) [Full](screen-map/share-dialog-mobile-full.jpg) | FIXED | Copy link failed contrast (3.3:1). | 5 |
| Share dialog, copied | Paste the link | [Fold](screen-map/share-link-copied-desktop-fold.jpg) [Full](screen-map/share-link-copied-desktop-full.jpg) | [Fold](screen-map/share-link-copied-mobile-fold.jpg) [Full](screen-map/share-link-copied-mobile-full.jpg) | FIXED | Copied label failed contrast. | 4 |
| Shared Zap opened | Test Zap | [Fold](screen-map/share-link-opened-desktop-fold.jpg) [Full](screen-map/share-link-opened-desktop-full.jpg) | [Fold](screen-map/share-link-opened-mobile-fold.jpg) [Full](screen-map/share-link-opened-mobile-full.jpg) | FIXED | Title was cut off on mobile: now two lines. | 25 |
| Broken share link | Open another Zap | [Fold](screen-map/share-link-broken-desktop-fold.jpg) [Full](screen-map/share-link-broken-desktop-full.jpg) | [Fold](screen-map/share-link-broken-mobile-fold.jpg) [Full](screen-map/share-link-broken-mobile-full.jpg) | FIXED | Color and tap targets only. | 22 |
| Zap runs `#/runs` | Open a run | [Fold](screen-map/runs-desktop-fold.jpg) [Full](screen-map/runs-desktop-full.jpg) | [Fold](screen-map/runs-mobile-fold.jpg) [Full](screen-map/runs-mobile-full.jpg) | FIXED | Run descriptions were cut off beside empty columns: columns resized. | 5 |
| Zap runs, one Zap | Open a run | [Fold](screen-map/runs-filtered-desktop-fold.jpg) [Full](screen-map/runs-filtered-desktop-full.jpg) | [Fold](screen-map/runs-filtered-mobile-fold.jpg) [Full](screen-map/runs-filtered-mobile-full.jpg) | FIXED | Run descriptions were cut off. | 5 |
| Zap runs, no results | Clear search | [Fold](screen-map/runs-search-empty-desktop-fold.jpg) [Full](screen-map/runs-search-empty-desktop-full.jpg) | [Fold](screen-map/runs-search-empty-mobile-fold.jpg) [Full](screen-map/runs-search-empty-mobile-full.jpg) | FIXED | No way out of the empty state: added Clear search. | 5 |
| Run details `#/runs/:id` | Open this Zap | [Fold](screen-map/run-details-desktop-fold.jpg) [Full](screen-map/run-details-desktop-full.jpg) | [Fold](screen-map/run-details-mobile-fold.jpg) [Full](screen-map/run-details-mobile-full.jpg) | FIXED | Close button was 32px. | 3 |
| Run details, technical details | Open this Zap | [Fold](screen-map/run-technical-details-desktop-fold.jpg) [Full](screen-map/run-technical-details-desktop-full.jpg) | [Fold](screen-map/run-technical-details-mobile-fold.jpg) [Full](screen-map/run-technical-details-mobile-full.jpg) | FIXED | Text raised from 11px to 12px. | 3 |
| Templates `#/templates` | Use template | [Fold](screen-map/templates-desktop-fold.jpg) [Full](screen-map/templates-desktop-full.jpg) | [Fold](screen-map/templates-mobile-fold.jpg) [Full](screen-map/templates-mobile-full.jpg) | FIXED | Card titles left single words on the last line. Heading order skipped a level. | 18 |
| Templates, one category | Use template | [Fold](screen-map/templates-category-desktop-fold.jpg) [Full](screen-map/templates-category-desktop-full.jpg) | [Fold](screen-map/templates-category-mobile-fold.jpg) [Full](screen-map/templates-category-mobile-full.jpg) | FIXED | Category buttons were 36px on mobile. | 12 |
| Templates, no results | Clear search | [Fold](screen-map/templates-search-empty-desktop-fold.jpg) [Full](screen-map/templates-search-empty-desktop-full.jpg) | [Fold](screen-map/templates-search-empty-mobile-fold.jpg) [Full](screen-map/templates-search-empty-mobile-full.jpg) | FIXED | No way out of the empty state: added Clear search. | 10 |
| Apps `#/apps` | Use in a Zap | [Fold](screen-map/apps-desktop-fold.jpg) [Full](screen-map/apps-desktop-full.jpg) | [Fold](screen-map/apps-mobile-fold.jpg) [Full](screen-map/apps-mobile-full.jpg) | FIXED | Buttons were 36px on mobile. | 19 |
| Apps, search results | Use in a Zap | [Fold](screen-map/apps-search-desktop-fold.jpg) [Full](screen-map/apps-search-desktop-full.jpg) | [Fold](screen-map/apps-search-mobile-fold.jpg) [Full](screen-map/apps-search-mobile-full.jpg) | FIXED | Browser-blue clear icon: now neutral. | 7 |
| Apps, no results | Clear search | [Fold](screen-map/apps-search-empty-desktop-fold.jpg) [Full](screen-map/apps-search-empty-desktop-full.jpg) | [Fold](screen-map/apps-search-empty-mobile-fold.jpg) [Full](screen-map/apps-search-empty-mobile-full.jpg) | FIXED | No way out of the empty state: added Clear search. | 4 |
| Page not found `/any-other-path` | Go to Home | [Fold](screen-map/not-found-desktop-fold.jpg) [Full](screen-map/not-found-desktop-full.jpg) | [Fold](screen-map/not-found-mobile-fold.jpg) [Full](screen-map/not-found-mobile-full.jpg) | FIXED | Next.js default page turned dark on dark-mode devices: replaced. | 0 |
| Error page | Try again | [Fold](screen-map/error-desktop-fold.jpg) [Full](screen-map/error-desktop-full.jpg) | [Fold](screen-map/error-mobile-fold.jpg) [Full](screen-map/error-mobile-full.jpg) | FIXED | Next.js default page turned dark on dark-mode devices: replaced. | New check |

## Fixes by pass

1. **Spacing:** one stat strip instead of three cards, even padding on cards and dialogs, more height for step cards on mobile.
2. **Color:** warm cream palette replaced with white, `#F7F8F9` and `#E5E7EB`. One accent, `#D24304`, dark enough for white text (4.6:1, was 3.3:1). All text passes AA.
3. **Icons:** Lucide at 16 to 18px with a 1.5 stroke everywhere. "✓" text glyphs removed.
4. **Copy:** arrows removed from Zap and template names, "A · B" strings rewritten, "~41 hrs" is now "41 hours".
5. **Typography:** tabular numbers on counts, dates and amounts. Headings no longer leave one word on the last line. Step titles are no longer cut off.
6. **Layout:** duplicate page titles removed. Create Zap is above the fold on mobile. No sideways scroll in any view.
7. **Details:** 44px tap targets on touch screens, clear focus rings, every empty state has a Clear search button, a message for links to Zaps that are gone.
8. **Visuals:** README screenshots, social image and favicon regenerated from the real app.
9. **Motion:** springs, staggered entrances, the glow and press scaling replaced with one 200ms transition. The reduced motion setting is respected.

## What the script checks

Console errors and warnings, page errors, failed requests, broken images, sideways scroll, anything past the screen edge, dark blocks, text under 11px, AA contrast, cut-off headings and 44px tap targets on mobile. Results are in [`screen-map/report.json`](screen-map/report.json). Text cut off with "..." in list rows is intended: the full text is one tap away.
