// Captures every route and state of the app at 1280x800 and 390x844 and checks each one.
// Usage: npm run build && npm run start, then: node scripts/screen-map.mjs [only-this-state ...]
// Needs Playwright with Chromium. BASE_URL and OUT_DIR can be set in the environment.
import { createRequire } from "node:module";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";

const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = process.env.OUT_DIR ?? "docs/screen-map";
const only = process.argv.slice(2);
const SIZES = { desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 844 } };

const button = (p, name) => p.getByRole("button", { name }).filter({ visible: true }).first();
const step = (p, n) => p.locator("ol[aria-label='Steps in this Zap'] > li").nth(n - 1);
const openStep = (p, n) => step(p, n).locator("button[aria-pressed]").click();
const tab = (p, name) => p.getByRole("tab", { name }).click();
const search = (p, text) => p.getByRole("searchbox").last().fill(text);
const rowMenu = (p) => button(p, /^More options for/).click();
const item = (p, name) => p.getByRole("menuitem", { name }).click();
const createZap = async (p) => {
  await button(p, /^Create/).click();
  await step(p, 2).waitFor();
};
const testDone = async (p) => {
  await button(p, "Test Zap").click();
  await p.getByText("Test finished in").waitFor();
};

/** [name, path, actions]. `only` limits a state to one size. */
export const STATES = [
  ["home", "#/home"],
  ["home-zap-menu", "#/home", rowMenu],
  ["home-zap-switched-off", "#/home", (p) => p.getByRole("switch").first().click()],
  ["home-rename-dialog", "#/home", async (p) => { await rowMenu(p); await item(p, "Rename"); }],
  ["home-delete-undo", "#/home", async (p) => { await rowMenu(p); await item(p, "Delete"); }],
  ["mobile-menu", "#/home", (p) => button(p, "Open menu").click(), "mobile"],
  ["zaps", "#/zaps"],
  ["zaps-filter-off", "#/zaps", (p) => button(p, /^Off \(/).click()],
  ["zaps-search", "#/zaps", (p) => search(p, "slack")],
  ["zaps-search-empty", "#/zaps", (p) => search(p, "no such zap")],
  ["zaps-sorted-by-runs", "#/zaps", (p, m) => (m ? p.getByLabel("Sort by").selectOption("runs") : button(p, "Runs this month").click())],
  ["zaps-missing-zap", "#/zaps/not-a-zap"],
  ["editor", "#/zaps/lead"],
  ["editor-rename", "#/zaps/lead", (p) => p.locator("h1 button").click()],
  ["editor-blank-zap", "#/home", createZap],
  ["editor-blank-switch-blocked", "#/home", async (p) => { await createZap(p); await p.getByRole("switch").filter({ visible: true }).click(); }],
  ["editor-pick-trigger", "#/home", async (p) => { await createZap(p); await openStep(p, 1); }],
  ["editor-pick-action", "#/zaps/lead", (p) => button(p, "Add a step before step 2").click()],
  ["editor-pick-event", "#/zaps/lead", async (p) => { await button(p, "Add a step before step 2").click(); await button(p, /OpenAI/).click(); }],
  ["editor-pick-empty", "#/zaps/lead", async (p) => { await button(p, "Add a step before step 2").click(); await search(p, "no such app"); }],
  ["editor-step-menu", "#/zaps/lead", async (p) => { await step(p, 2).hover(); await button(p, "Options for step 2").click(); }],
  ["editor-step-off", "#/zaps/lead", async (p) => { await step(p, 2).hover(); await button(p, "Options for step 2").click(); await item(p, "Turn off step"); }],
  ["step-setup", "#/zaps/lead", (p) => openStep(p, 4)],
  ["step-configure", "#/zaps/lead", async (p) => { await openStep(p, 4); await tab(p, "Configure"); }],
  ["step-configure-sample", "#/zaps/lead", async (p) => { await openStep(p, 1); await tab(p, "Configure"); }],
  ["step-insert-data", "#/zaps/lead", async (p) => { await openStep(p, 3); await tab(p, "Configure"); await button(p, /^Insert data into/).click(); }],
  ["step-test", "#/zaps/lead", async (p) => { await openStep(p, 2); await tab(p, "Test"); }],
  ["step-test-done", "#/zaps/lead", async (p) => { await openStep(p, 2); await tab(p, "Test"); await button(p, "Test step").click(); await button(p, "Test again").waitFor(); }],
  ["step-test-running", "#/zaps/lead", async (p) => { await openStep(p, 2); await tab(p, "Test"); await button(p, "Test step").click(); }, "", 250],
  ["zap-test-running", "#/zaps/lead", (p) => button(p, "Test Zap").click(), "", 1050],
  ["zap-test-done", "#/zaps/lead", testDone],
  ["share-dialog", "#/zaps/lead", (p) => button(p, "Share").click()],
  ["share-link-copied", "#/zaps/lead", async (p) => { await button(p, "Share").click(); await button(p, "Copy link").click(); }],
  ["share-link-opened", "#/zaps/lead", async (p) => {
    await button(p, "Share").click();
    const link = await p.getByLabel("Share link").inputValue();
    await p.goto("about:blank");
    await p.goto(link);
    await p.getByText("This is your own copy").waitFor();
  }],
  ["share-link-broken", "#/share/broken", (p) => p.getByText("That share link did not work").waitFor()],
  ["runs", "#/runs"],
  ["runs-filtered", "#/runs", (p) => p.getByLabel("Show runs from").selectOption("invoice")],
  ["runs-search-empty", "#/runs", (p) => search(p, "no such run")],
  ["run-details", "#/runs/run-1"],
  ["run-technical-details", "#/runs/run-1", (p) => p.getByText("Show technical details").click()],
  ["templates", "#/templates"],
  ["templates-category", "#/templates", (p) => button(p, "Finance").click()],
  ["templates-search-empty", "#/templates", (p) => search(p, "no such template")],
  ["apps", "#/apps"],
  ["apps-search", "#/apps", (p) => search(p, "email")],
  ["apps-search-empty", "#/apps", (p) => search(p, "no such app")],
  ["not-found", "no-such-page"],
  // Breaks number formatting, so the next render of Home really throws and the error page takes over.
  ["error", "#/home", async (p) => {
    await p.evaluate(() => { Number.prototype.toLocaleString = () => { throw new Error("screen map test"); }; });
    await p.getByRole("switch").first().click();
    await p.getByText("Something went wrong").waitFor();
  }],
];

/** Runs in the page. Returns a list of plain-text problems, plus how much taller the content is than the screen. */
function inspect(mobile) {
  const issues = [];
  const say = (s) => issues.push(s);
  const W = window.innerWidth;
  const name = (el) => `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40)}"`;
  if (document.documentElement.scrollWidth > W) say(`page scrolls sideways: ${document.documentElement.scrollWidth} > ${W}`);
  for (const i of document.images) if (i.complete && i.naturalWidth === 0) say(`broken image ${i.src}`);

  const dialogs = [...document.querySelectorAll("[aria-modal=true]")];
  const menu = document.querySelector("[role=menu]");
  const root = menu ?? dialogs.at(-1) ?? document.body;

  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const backdrop = (el) => { const stack = []; for (let e = el; e; e = e.parentElement) stack.unshift(rgba(getComputedStyle(e).backgroundColor)); return stack.reduce((under, c) => over(c, under), [255, 255, 255]); };
  const alpha = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < window.innerHeight && el.checkVisibility({ visibilityProperty: true }); };

  for (const el of root.querySelectorAll("*")) {
    if (!shown(el)) continue;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (el.closest(".sr-only")) continue;
    if (r.right > W + 1 || r.left < -1) say(`runs past the screen edge: ${name(el)}`);
    if (r.width * r.height > 20000 && rgba(s.backgroundColor)[3] > 0.9 && lum(backdrop(el)) < 0.1) say(`dark block: ${name(el)}`);
    const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
    if (text && !(el instanceof SVGElement)) {
      const size = parseFloat(s.fontSize);
      if (size < 11) say(`text under 11px (${size}): ${name(el)}`);
      if (!el.closest(":disabled")) {
        const bg = backdrop(el);
        const c = rgba(s.color);
        const fg = over([c[0], c[1], c[2], c[3] * alpha(el)], bg);
        const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
        const ratio = (hi + 0.05) / (lo + 0.05);
        if (ratio < (size >= 24 || (size >= 18.66 && s.fontWeight >= 700) ? 3 : 4.5) - 0.005) say(`contrast ${ratio.toFixed(2)}: ${name(el)}`);
      }
      if (/^H[1-3]$/.test(el.tagName) && el.scrollWidth > el.clientWidth + 1) say(`heading cut off: ${name(el)}`);
    }
  }
  if (mobile) {
    for (const el of root.querySelectorAll("a[href], button, input, select, textarea, summary, [role=textbox]")) {
      if (!shown(el) || el.disabled) continue;
      const r = el.getBoundingClientRect();
      let { width: w, height: h } = r;
      for (const pseudo of ["::before", "::after"]) {
        const s = getComputedStyle(el, pseudo);
        if (s.content !== "none" && s.position === "absolute") { w = Math.max(w, parseFloat(s.width) || 0); h = Math.max(h, parseFloat(s.height) || 0); }
      }
      if (Math.round(w) < 44 || Math.round(h) < 44) say(`tap target ${Math.round(w)}x${Math.round(h)}: ${name(el)}`);
    }
  }
  const extra = [...(dialogs.at(-1) ?? document).querySelectorAll("*")]
    .filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowY) && !el.closest("[role=menu], pre, textarea, [role=textbox]"))
    .map((el) => el.scrollHeight - el.clientHeight);
  return { issues: [...new Set(issues)], extra: Math.max(0, document.documentElement.scrollHeight - window.innerHeight, ...extra) };
}

async function capture(browser, size, [name, path, act, , wait], height) {
  const mobile = size === "mobile";
  const context = await browser.newContext({
    viewport: { ...SIZES[size], height: height ?? SIZES[size].height },
    isMobile: mobile,
    hasTouch: mobile,
    permissions: ["clipboard-read", "clipboard-write"],
    timezoneId: "America/New_York",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const problems = [];
  const expected = (url) => name === "not-found" && url.endsWith(path);
  const planned = (text) => name === "error" && text.includes("screen map test");
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && !expected(m.location().url) && !planned(m.text()) && problems.push(`console ${m.type()}: ${m.text().slice(0, 160)}`));
  page.on("pageerror", (e) => !planned(e.message) && problems.push(`page error: ${e.message.slice(0, 160)}`));
  page.on("requestfailed", (r) => !/ERR_ABORTED/.test(r.failure()?.errorText) && problems.push(`request failed: ${r.url()}`));
  page.on("response", (r) => r.status() >= 400 && !expected(r.url()) && problems.push(`HTTP ${r.status()}: ${r.url()}`));
  try {
    await page.goto(`${BASE}/${path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(350);
    await act?.(page, mobile);
    await page.waitForTimeout(wait ?? 650);
    const { issues, extra } = await page.evaluate(inspect, mobile);
    await page.screenshot({ path: `${OUT}/${name}-${size}-${height ? "full" : "fold"}.jpg`, type: "jpeg", quality: 82 });
    return { extra, issues: [...problems, ...issues] };
  } catch (e) {
    return { extra: 0, issues: [`could not reach this state: ${e.message.split("\n")[0]}`] };
  } finally {
    await context.close();
  }
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const jobs = STATES.filter(([n]) => !only.length || only.includes(n)).flatMap((s) => Object.keys(SIZES).filter((z) => !s[3] || s[3] === z).map((z) => [z, s]));
const report = {};
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const [size, state] = job;
      const fold = await capture(browser, size, state);
      let issues = fold.issues;
      // The app scrolls inside its own panes, so the full-page shot replays the state on a taller screen.
      if (fold.extra > 2) {
        const full = await capture(browser, size, state, SIZES[size].height + fold.extra);
        issues = [...new Set([...issues, ...full.issues])];
      } else if (!issues.some((i) => i.startsWith("could not"))) copyFileSync(`${OUT}/${state[0]}-${size}-fold.jpg`, `${OUT}/${state[0]}-${size}-full.jpg`);
      report[`${state[0]}-${size}`] = issues;
    }
  }),
);
await browser.close();
const sorted = Object.fromEntries(Object.entries(report).sort(([a], [b]) => a.localeCompare(b)));
if (!only.length) writeFileSync(`${OUT}/report.json`, `${JSON.stringify(sorted, null, 2)}\n`);
const failed = Object.entries(sorted).filter(([, i]) => i.length);
for (const [k, issues] of failed) console.log(`${k}\n  ${issues.join("\n  ")}`);
console.log(`${Object.keys(sorted).length} views checked, ${failed.length} with problems.`);
process.exitCode = failed.length ? 1 : 0;
