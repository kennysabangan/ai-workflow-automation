import { firstName, isEmail, num, requireFields, shortId, str, StepError, usd } from "./engine";
import type { Workflow } from "./types";

type Company = { name: string; industry: string; employees: number | null; region: string; signals: string[] };
type Research = { domain: string; match: "company" | "domain_only" | "personal_email"; confidence: number; company: Company };
type Score = { score: number; tier: "A" | "B" | "C"; confidence: number; reasons: { signal: string; points: number; max: number }[]; next_action: string };
type Crm = { deal: { id: string; owner: string } | null };

// Stand-in for an enrichment API. Every company here is fictional.
const DIRECTORY: Record<string, Company> = {
  "northfieldlogistics.example": {
    name: "Northfield Logistics",
    industry: "Logistics",
    employees: 240,
    region: "US Midwest",
    signals: ["Hiring 3 operations roles", "Uses HubSpot and Slack"],
  },
  "brightharbor.example": { name: "Bright Harbor Dental", industry: "Healthcare", employees: 38, region: "US Northeast", signals: ["Opened a second location"] },
  "papercranestudio.example": { name: "Paper Crane Studio", industry: "Design", employees: 3, region: "Canada", signals: [] },
};
const TARGET_INDUSTRIES = ["Logistics", "Healthcare", "Professional services", "Real estate"];
const PERSONAL = ["gmail.com", "outlook.com", "yahoo.com", "icloud.com", "mail.example"];

export const leadWorkflow: Workflow = {
  id: "lead-qualification",
  name: "Inbound lead enrichment & AI qualification",
  short: "Lead qualification",
  route: "Webhook → HubSpot + Slack",
  description: "Research the company behind a form fill, score it against the ideal customer profile, then create the deal and alert the right rep.",
  roi: { runsPerMonth: 400, maxRuns: 2000, manualMinutes: 14, hourlyCost: 38, errorBefore: 9, errorAfter: 1.5, residualMinutes: 1 },
  samples: [
    {
      id: "strong",
      label: "Strong fit",
      payload: {
        name: "Dana Whitlock",
        email: "dana@northfieldlogistics.example",
        role: "VP Operations",
        budget_usd: 25000,
        message: "We re-key about 300 shipment updates a day between email and our TMS. Need this automated before our Q2 volume ramp.",
        source: "website/contact",
      },
    },
    {
      id: "weak",
      label: "Poor fit",
      payload: {
        name: "Theo Marsh",
        email: "theo@papercranestudio.example",
        role: "Freelance designer",
        budget_usd: 300,
        message: "Just curious what you charge.",
        source: "website/contact",
      },
    },
    { id: "invalid", label: "Missing email", payload: { name: "Dana Whitlock", role: "VP Operations", message: "Please call me.", source: "website/contact" } },
  ],
  steps: [
    {
      id: "webhook",
      name: "Webhook received",
      app: "Website form",
      kind: "trigger",
      icon: "webhook",
      description: "Accepts the form post and rejects payloads that can't be worked.",
      latency: [60, 60],
      run: ({ payload }) => {
        requireFields(payload, ["name", "email"]);
        const email = str(payload.email).toLowerCase();
        if (!isEmail(email)) throw new StepError(`"${email}" is not a valid email address`);
        return {
          input: payload,
          output: { event_id: `evt_${shortId(JSON.stringify(payload))}`, accepted: true, lead: { ...payload, email } },
          summary: `Accepted ${email}`,
          log: ["POST /hooks/lead 202", `Schema valid, email normalized to ${email}`],
        };
      },
    },
    {
      id: "research",
      name: "Company research",
      app: "Enrichment API",
      kind: "action",
      icon: "search",
      description: "Looks up the sender's domain for industry, headcount and buying signals.",
      latency: [520, 260],
      run: ({ payload }) => {
        const domain = str(payload.email).toLowerCase().split("@")[1];
        const known = Object.hasOwn(DIRECTORY, domain) ? DIRECTORY[domain] : undefined;
        const personal = PERSONAL.includes(domain);
        const output: Research = {
          domain,
          match: known ? "company" : personal ? "personal_email" : "domain_only",
          confidence: known ? 0.96 : personal ? 0.1 : 0.4,
          company: known ?? { name: str(payload.company) || domain, industry: "Unknown", employees: null, region: "Unknown", signals: [] },
        };
        return {
          input: { domain },
          output,
          summary: known ? `${known.name}, ${known.employees} staff` : "No company record found",
          log: known
            ? [`Matched ${domain} to ${known.name}`, `${known.industry}, ${known.employees} employees, ${known.region}`]
            : [`No directory match for ${domain}. Continuing with low confidence.`],
        };
      },
    },
    {
      id: "score",
      name: "AI ICP scoring",
      app: "LLM, structured output",
      kind: "ai",
      icon: "sparkle",
      description: "Scores the lead against the ideal customer profile and explains each point.",
      latency: [700, 300],
      promptOverhead: 640,
      run: ({ payload, outputs }) => {
        const { company, confidence } = outputs.research as Research;
        const role = str(payload.role);
        const message = str(payload.message);
        const budget = num(payload.budget_usd);
        const staff = company.employees ?? 0;

        const reasons = [
          { signal: `Industry: ${company.industry}`, points: TARGET_INDUSTRIES.includes(company.industry) ? 25 : 6, max: 25 },
          { signal: company.employees ? `${staff} employees` : "Headcount unknown", points: staff >= 500 ? 25 : staff >= 50 ? 21 : staff >= 15 ? 15 : 5, max: 25 },
          { signal: `Role: ${role || "not given"}`, points: /chief|c[eoft]o|founder|owner|vp|head|director/i.test(role) ? 20 : /manager|lead/i.test(role) ? 13 : 4, max: 20 },
          { signal: "Stated pain and timing", points: (/automat|manual|re-key|hours|error|backlog/i.test(message) ? 10 : 2) + (/before|deadline|asap|month|week|q[1-4]/i.test(message) ? 8 : 0), max: 18 },
          { signal: `Budget: ${usd(budget)}`, points: budget >= 50000 ? 12 : budget >= 10000 ? 9 : budget >= 3000 ? 6 : 2, max: 12 },
        ];
        const score = reasons.reduce((sum, r) => sum + r.points, 0);
        const tier = score >= 75 ? "A" : score >= 50 ? "B" : "C";
        const output: Score = {
          score,
          tier,
          confidence: Math.round((0.55 + confidence * 0.4) * 100) / 100,
          reasons,
          next_action: tier === "A" ? "call_today" : tier === "B" ? "email_within_24h" : "add_to_nurture",
        };
        return {
          input: { icp: "ops-heavy teams, 50+ staff", lead: { role, budget_usd: budget, message }, company },
          output,
          summary: `Score ${score}/100, tier ${tier}`,
          log: [`Scored ${score}/100, tier ${tier}`, "Response matched JSON Schema icp_score.v3"],
        };
      },
    },
    {
      id: "crm",
      name: "Upsert CRM record",
      app: "HubSpot",
      kind: "action",
      icon: "crm",
      description: "Creates or updates the contact, and opens a deal only when the tier earns one.",
      latency: [340, 180],
      run: ({ payload, outputs }) => {
        const { score, tier } = outputs.score as Score;
        const { company } = outputs.research as Research;
        const email = str(payload.email).toLowerCase();
        const owner = tier === "A" ? "Senior AE queue" : "Inbound SDR queue";
        const deal = tier === "C" ? null : { id: `deal_${shortId(email, 6)}`, name: `${company.name}: workflow automation`, stage: "appointmentscheduled", amount: num(payload.budget_usd), owner };
        return {
          input: { idempotency_key: email, properties: { email, company: company.name, icp_score: score, icp_tier: tier } },
          output: { contact: { id: `con_${shortId(email, 6)}`, lifecyclestage: deal ? "salesqualifiedlead" : "subscriber" }, deal },
          summary: deal ? `Deal opened for ${usd(num(payload.budget_usd))}` : "Contact saved, no deal opened",
          log: ["Contact upserted by email, no duplicate created", deal ? `Deal ${deal.id} assigned to ${owner}` : "Tier C: added to nurture list"],
        };
      },
    },
    {
      id: "alert",
      name: "Personalized Slack alert",
      app: "Slack",
      kind: "action",
      icon: "slack",
      description: "Tells the owner why this lead matters and what to say first.",
      latency: [180, 120],
      run: ({ payload, outputs }) => {
        const { score, tier } = outputs.score as Score;
        const { company } = outputs.research as Research;
        const { deal } = outputs.crm as Crm;
        if (!deal)
          return {
            status: "skipped",
            input: { tier, rule: "alert only when tier is A or B" },
            output: { skipped: true, reason: "Tier C leads go to the weekly digest" },
            summary: "Skipped, tier C goes to digest",
            log: ["Condition tier in [A, B] was false. No alert sent."],
          };
        const channel = tier === "A" ? "#sales-priority" : "#sales-inbound";
        const text = [
          `${str(payload.name)}, ${str(payload.role) || "role unknown"} at ${company.name}. Score ${score}, tier ${tier}.`,
          `They wrote: "${str(payload.message)}"`,
          `Suggested opener: "Hi ${firstName(str(payload.name))}, ${company.signals[0] ? `I saw ${company.name} is ${company.signals[0].charAt(0).toLowerCase()}${company.signals[0].slice(1)}. ` : ""}Which part of the process costs you the most time today?"`,
        ].join("\n\n");
        return {
          input: { channel, deal_id: deal.id, text },
          output: { ok: true, channel, ts: `${shortId(text, 6)}.0001` },
          summary: `Posted to ${channel}`,
          log: [`chat.postMessage to ${channel} ok`],
          preview: { channel: `Slack ${channel}`, body: text },
        };
      },
    },
  ],
};
