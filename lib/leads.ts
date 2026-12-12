// Sample business, lead types and the deterministic scoring model used in mock mode.
// Every business, person and URL here is fictional sample data.

export const BUSINESS = {
  name: "Larkspur Home Services",
  city: "Austin, TX",
  bookingBase: "https://book.larkspur-demo.example",
  emailFrom: "estimates@larkspur-demo.example",
};

export const SERVICES = [
  "Electrical panel upgrade",
  "EV charger install",
  "Bathroom remodel",
  "Kitchen remodel",
  "Outlet / small repair",
] as const;
export const BUDGETS = ["Under $1k", "$1k–$5k", "$5k–$15k", "$15k–$50k", "$50k+"] as const;
export const TIMELINES = ["Within 2 weeks", "1–3 months", "3–6 months", "Just researching"] as const;

export type Lead = {
  name: string;
  email: string;
  phone: string;
  company: string;
  zip: string;
  service: (typeof SERVICES)[number];
  budget: (typeof BUDGETS)[number];
  timeline: (typeof TIMELINES)[number];
  message: string;
};

export type Tier = "Hot" | "Warm" | "Nurture";

export type Qualification = {
  score: number;
  tier: Tier;
  /** 0–1: how sure the model is about its own score. Below the threshold, a human reviews. */
  confidence: number;
  summary: string;
  reasoning: { signal: string; points: number; note: string }[];
};

/** Leads scored below this confidence pause for human approval before anything is sent. */
export const CONFIDENCE_THRESHOLD = 0.7;

export type Preset = { id: string; label: string; hint: string; lead: Lead };

export const PRESETS: Preset[] = [
  {
    id: "property-manager",
    label: "Property manager",
    hint: "Clear, high-value job",
    lead: {
      name: "Renee Calloway",
      email: "renee@cedarrowproperties.example",
      phone: "(512) 555-0142",
      company: "Cedar Row Properties",
      zip: "78704",
      service: "Electrical panel upgrade",
      budget: "$50k+",
      timeline: "Within 2 weeks",
      message:
        "We manage a 24-unit apartment building in South Austin. Several units still have 100A panels and our insurer flagged them. Need a quote for upgrading all panels including permits, ideally starting this month.",
    },
  },
  {
    id: "mixed-signals",
    label: "Mixed signals",
    hint: "Needs human review",
    lead: {
      name: "Jordan Pike",
      email: "jordan.pike@mail.example",
      phone: "(512) 555-0187",
      company: "",
      zip: "78745",
      service: "Kitchen remodel",
      budget: "$15k–$50k",
      timeline: "Just researching",
      message: "Thinking about redoing the kitchen sometime next year, maybe. What do you usually charge?",
    },
  },
  {
    id: "price-shopper",
    label: "Price shopper",
    hint: "Small job, out of area",
    lead: {
      name: "Sam Ortega",
      email: "sam.o@mail.example",
      phone: "",
      company: "",
      zip: "76501",
      service: "Outlet / small repair",
      budget: "Under $1k",
      timeline: "Just researching",
      message: "how much to add an outlet?",
    },
  },
];

const FREE_DOMAINS = ["gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com", "mail.example"];

const BUDGET_POINTS: Record<Lead["budget"], number> = {
  "Under $1k": 4,
  "$1k–$5k": 12,
  "$5k–$15k": 19,
  "$15k–$50k": 25,
  "$50k+": 30,
};
export const BUDGET_VALUE: Record<Lead["budget"], number> = {
  "Under $1k": 450,
  "$1k–$5k": 3000,
  "$5k–$15k": 10000,
  "$15k–$50k": 28000,
  "$50k+": 72000,
};
const TIMELINE_POINTS: Record<Lead["timeline"], number> = {
  "Within 2 weeks": 22,
  "1–3 months": 15,
  "3–6 months": 9,
  "Just researching": 2,
};

export const domainOf = (email: string) => (email.split("@")[1] ?? "").toLowerCase().trim();
export const isPersonalEmail = (email: string) => FREE_DOMAINS.includes(domainOf(email));
export const inServiceArea = (zip: string) => /^78(6|7)\d{2}$/.test(zip.trim());
export const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";
export const tierFor = (score: number): Tier => (score >= 75 ? "Hot" : score >= 50 ? "Warm" : "Nurture");

/** Short deterministic id, e.g. for CRM records. */
export function shortId(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(0, 6);
}

/** Rule-based stand-in for the LLM's judgement (used when no API key is configured). */
export function scoreLead(lead: Lead): Qualification {
  const r: Qualification["reasoning"] = [];
  r.push({ signal: "Budget", points: BUDGET_POINTS[lead.budget], note: `${lead.budget} stated budget` });
  r.push({ signal: "Timeline", points: TIMELINE_POINTS[lead.timeline], note: lead.timeline });

  const highValue = lead.service !== "Outlet / small repair";
  r.push({
    signal: "Service fit",
    points: highValue ? 12 : 5,
    note: highValue ? `${lead.service} is a core, high-margin service` : "Small job, low ticket size",
  });

  const personal = isPersonalEmail(lead.email);
  r.push({
    signal: "Email domain",
    points: personal ? 3 : 8,
    note: personal ? "Personal mailbox" : `Business domain (${domainOf(lead.email)})`,
  });

  const words = lead.message.trim().split(/\s+/).filter(Boolean).length;
  const keywords = ["units", "permit", "insurer", "property", "commercial", "quote", "shower", "vanity", "charger"];
  const hits = keywords.filter((k) => lead.message.toLowerCase().includes(k));
  r.push({
    signal: "Request detail",
    points: Math.min(10, (words > 25 ? 6 : words > 10 ? 3 : 1) + hits.length * 2),
    note: `${words} words${hits.length ? `; mentions ${hits.slice(0, 3).join(", ")}` : ""}`,
  });

  const area = inServiceArea(lead.zip);
  r.push({
    signal: "Service area",
    points: area ? 6 : -6,
    note: area ? `ZIP ${lead.zip} is inside the Austin service area` : `ZIP ${lead.zip || "n/a"} is outside the service area`,
  });
  if (lead.phone.trim()) r.push({ signal: "Phone provided", points: 4, note: "Reachable by call or SMS" });

  const score = Math.max(1, Math.min(99, r.reduce((s, x) => s + x.points, 0)));
  const tier = tierFor(score);

  // Confidence drops when signals disagree or the request is vague.
  let confidence = 0.94;
  const bigBudget = BUDGET_POINTS[lead.budget] >= BUDGET_POINTS["$15k–$50k"];
  if (bigBudget && lead.timeline === "Just researching") confidence -= 0.2;
  if (words < 20) confidence -= 0.08;
  if (Math.min(Math.abs(score - 75), Math.abs(score - 50)) < 8) confidence -= 0.1;
  if (!lead.phone.trim()) confidence -= 0.04;
  confidence = Math.round(Math.max(0.3, Math.min(0.97, confidence)) * 100) / 100;

  const summary =
    confidence < CONFIDENCE_THRESHOLD
      ? "Mixed signals: real budget but no timeline and a vague request. A person should confirm before we commit an estimator's time."
      : tier === "Hot"
        ? `High-intent ${lead.company ? "commercial" : "residential"} lead with clear scope, budget and urgency. Book the senior estimator now.`
        : tier === "Warm"
          ? "Solid project with a real budget. Offer a design consult and follow up promptly."
          : "Low-ticket or out-of-area inquiry. Reply helpfully and add to the nurture list; no estimator time.";
  return { score, tier, confidence, summary, reasoning: r };
}
