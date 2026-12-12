// Deterministic lead-intake workflow engine.
// Every business, person and URL here is fictional sample data.

export const BUSINESS = {
  name: "Larkspur Home Services",
  city: "Austin, TX",
  tagline: "Electrical, remodeling & EV charging",
  bookingBase: "https://book.larkspur-demo.example/estimate",
};

export const SERVICES = [
  "Electrical panel upgrade",
  "EV charger install",
  "Bathroom remodel",
  "Kitchen remodel",
  "Outlet / small repair",
] as const;

export const BUDGETS = ["Under $1k", "$1k–$5k", "$5k–$15k", "$15k–$50k", "$50k+"] as const;

export const TIMELINES = [
  "Within 2 weeks",
  "1–3 months",
  "3–6 months",
  "Just researching",
] as const;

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
  summary: string;
  reasoning: { signal: string; points: number; note: string }[];
  model: string;
  mode: "demo" | "live";
};

export type Preset = { id: string; label: string; hint: string; lead: Lead };

export const PRESETS: Preset[] = [
  {
    id: "property-manager",
    label: "Property manager",
    hint: "24-unit panel upgrade",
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
    id: "homeowner",
    label: "Homeowner",
    hint: "Primary bathroom remodel",
    lead: {
      name: "Jordan Pike",
      email: "jordan.pike@mail.example",
      phone: "(512) 555-0187",
      company: "",
      zip: "78745",
      service: "Bathroom remodel",
      budget: "$15k–$50k",
      timeline: "1–3 months",
      message:
        "Looking to fully redo our primary bathroom: walk-in shower, double vanity and new lighting. Would love to see photos of past work.",
    },
  },
  {
    id: "price-shopper",
    label: "Price shopper",
    hint: "Single outlet, out of area",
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

// Mock firmographic "database" used by the enrichment step.
const COMPANY_DB: Record<string, { industry: string; size: string; properties: number; website: string }> = {
  "cedarrowproperties.example": {
    industry: "Residential property management",
    size: "11–50 employees",
    properties: 6,
    website: "cedarrowproperties.example",
  },
};

const BUDGET_POINTS: Record<Lead["budget"], number> = {
  "Under $1k": 4,
  "$1k–$5k": 12,
  "$5k–$15k": 19,
  "$15k–$50k": 25,
  "$50k+": 30,
};
const BUDGET_VALUE: Record<Lead["budget"], number> = {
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

export function domainOf(email: string) {
  return (email.split("@")[1] ?? "").toLowerCase().trim();
}

export function inServiceArea(zip: string) {
  return /^78(6|7)\d{2}$/.test(zip.trim());
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(0, 6);
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "there";
}

export function tierFor(score: number): Tier {
  return score >= 75 ? "Hot" : score >= 50 ? "Warm" : "Nurture";
}

/** Rule-based qualification used in demo mode (and as the fallback for live AI). */
export function qualifyDeterministic(lead: Lead): Qualification {
  const r: Qualification["reasoning"] = [];
  r.push({ signal: "Budget", points: BUDGET_POINTS[lead.budget], note: `${lead.budget} stated budget` });
  r.push({ signal: "Timeline", points: TIMELINE_POINTS[lead.timeline], note: lead.timeline });

  const highValue = lead.service !== "Outlet / small repair";
  r.push({
    signal: "Service fit",
    points: highValue ? 12 : 5,
    note: highValue ? `${lead.service} is a core, high-margin service` : "Small job, low ticket size",
  });

  const domain = domainOf(lead.email);
  const business = domain && !FREE_DOMAINS.includes(domain);
  r.push({
    signal: "Email domain",
    points: business ? 8 : 3,
    note: business ? `Business domain (${domain})` : "Personal mailbox",
  });

  const words = lead.message.trim().split(/\s+/).filter(Boolean).length;
  const keywords = ["units", "permit", "insurer", "property", "commercial", "quote", "shower", "vanity", "charger"];
  const hits = keywords.filter((k) => lead.message.toLowerCase().includes(k));
  const detail = Math.min(10, (words > 25 ? 6 : words > 10 ? 3 : 1) + hits.length * 2);
  r.push({
    signal: "Request detail",
    points: detail,
    note: `${words} words${hits.length ? `; mentions ${hits.slice(0, 3).join(", ")}` : ""}`,
  });

  const area = inServiceArea(lead.zip);
  r.push({
    signal: "Service area",
    points: area ? 6 : -6,
    note: area ? `ZIP ${lead.zip} is inside the Austin service area` : `ZIP ${lead.zip || "n/a"} is outside the service area`,
  });

  if (lead.phone.trim()) r.push({ signal: "Phone provided", points: 4, note: "Reachable by call/SMS" });

  const score = Math.max(1, Math.min(99, r.reduce((s, x) => s + x.points, 0)));
  const tier = tierFor(score);
  const summary =
    tier === "Hot"
      ? `High-intent ${lead.company ? "commercial" : "residential"} lead with clear scope, budget and urgency. Route to senior estimator now.`
      : tier === "Warm"
        ? "Solid residential project with real budget and a near-term timeline. Worth a prompt, friendly follow-up."
        : "Low-ticket or out-of-area inquiry. Send helpful info and add to the nurture sequence.";
  return { score, tier, summary, reasoning: r, model: "rules-engine-v2", mode: "demo" };
}

export function enrich(lead: Lead) {
  const domain = domainOf(lead.email);
  const company = COMPANY_DB[domain];
  const area = inServiceArea(lead.zip);
  return {
    contact: { name: lead.name, email: lead.email, phone: lead.phone || null },
    email_type: FREE_DOMAINS.includes(domain) ? "personal" : "business",
    company: company
      ? { name: lead.company, ...company }
      : lead.company
        ? { name: lead.company, industry: "Unknown", size: "Unknown" }
        : null,
    segment: company || lead.company ? "Commercial" : "Residential",
    location: {
      zip: lead.zip,
      in_service_area: area,
      nearest_crew: area ? "South Austin crew" : null,
      drive_time_min: area ? 18 + (parseInt(lead.zip.slice(-2) || "0", 10) % 17) : null,
    },
    estimated_deal_value: BUDGET_VALUE[lead.budget],
    duplicate_check: { existing_contact: false, matched_on: null },
  };
}

export function routeToCrm(lead: Lead, q: Qualification, e: ReturnType<typeof enrich>) {
  const owner =
    q.tier === "Hot"
      ? "Marcus Lee · Senior Estimator"
      : q.tier === "Warm"
        ? "Priya Shah · Project Coordinator"
        : "Automated nurture";
  const stage = q.tier === "Hot" ? "Estimate requested" : q.tier === "Warm" ? "Qualified" : "Nurture";
  return {
    record_id: `LRK-${hash(lead.email + lead.name)}`,
    action: "create_contact_and_deal",
    pipeline: "Residential & Commercial Sales",
    stage,
    owner,
    deal_name: `${lead.company || lead.name} · ${lead.service}`,
    deal_value: e.estimated_deal_value,
    lead_score: q.score,
    tier: q.tier,
    tags: [q.tier.toLowerCase(), e.segment.toLowerCase(), lead.service.toLowerCase().replace(/[^a-z]+/g, "-")],
  };
}

export function draftEmail(lead: Lead, q: Qualification, crm: ReturnType<typeof routeToCrm>, booking: string) {
  const fn = firstName(lead.name);
  const subject =
    q.tier === "Hot"
      ? `${lead.company || fn}: next steps on your ${lead.service.toLowerCase()}`
      : q.tier === "Warm"
        ? `Ideas for your ${lead.service.toLowerCase()}, ${fn}`
        : `Thanks for reaching out, ${fn}`;
  const body =
    q.tier === "Hot"
      ? [
          `Hi ${fn},`,
          `Thanks for the detailed request. A ${lead.service.toLowerCase()} ${lead.company ? `for ${lead.company}` : "like yours"} is exactly the kind of project our licensed crew handles every week, permits included.`,
          `Marcus, our senior estimator, has held time this week for an on-site walkthrough. Pick a slot that works for you and he'll bring a written, itemized quote within 48 hours of the visit:`,
          booking,
          `Talk soon,\nThe ${BUSINESS.name} team`,
        ]
      : q.tier === "Warm"
        ? [
            `Hi ${fn},`,
            `A ${lead.service.toLowerCase()} is one of our favorite projects. I've attached a few recent before-and-after photos from homes near ${lead.zip}.`,
            `The best next step is a free 30-minute design consult where Priya walks through layout, materials and a realistic budget range. You can grab a time here:`,
            booking,
            `Best,\nPriya Shah, ${BUSINESS.name}`,
          ]
        : [
            `Hi ${fn},`,
            `Thanks for getting in touch. Simple jobs like this typically start around $180–$350 depending on wiring access.`,
            inServiceArea(lead.zip)
              ? "If you'd like an exact price, you can book a quick phone call here:"
              : `Your ZIP (${lead.zip}) is just outside our regular service area, but we're happy to recommend a trusted local electrician. You can still book a quick call here:`,
            booking,
            `Cheers,\nThe ${BUSINESS.name} team`,
          ];
  return {
    to: lead.email,
    from: "estimates@larkspur-demo.example",
    subject,
    body: body.join("\n\n"),
    personalization: [`first_name=${fn}`, `service=${lead.service}`, `owner=${crm.owner.split(" · ")[0]}`, `tier=${q.tier}`],
    send_mode: q.tier === "Hot" ? "send_immediately" : "send_after_review",
  };
}

export function slackMessage(lead: Lead, q: Qualification, crm: ReturnType<typeof routeToCrm>, e: ReturnType<typeof enrich>) {
  const channel = q.tier === "Hot" ? "#hot-leads" : q.tier === "Warm" ? "#new-leads" : "#nurture-feed";
  const emoji = q.tier === "Hot" ? "🔥" : q.tier === "Warm" ? "✨" : "🌱";
  return {
    channel,
    mention: q.tier === "Hot" ? "@marcus" : q.tier === "Warm" ? "@priya" : null,
    text: `${emoji} ${q.tier} lead (${q.score}/100): ${lead.company || lead.name} · ${lead.service}`,
    fields: {
      Budget: lead.budget,
      Timeline: lead.timeline,
      "Est. value": `$${e.estimated_deal_value.toLocaleString("en-US")}`,
      Owner: crm.owner.split(" · ")[0],
    },
    why: q.summary,
    buttons: ["Open in CRM", "Call now", "Reassign"],
  };
}

export function bookingLink(lead: Lead, q: Qualification, crm: ReturnType<typeof routeToCrm>) {
  const type = q.tier === "Hot" ? "onsite-walkthrough-60" : q.tier === "Warm" ? "design-consult-30" : "quick-call-15";
  const url = `${BUSINESS.bookingBase}?type=${type}&lead=${crm.record_id}`;
  const slots =
    q.tier === "Hot"
      ? ["Tomorrow · 9:00 AM", "Tomorrow · 1:30 PM", "Thu · 8:00 AM"]
      : q.tier === "Warm"
        ? ["Thu · 4:00 PM", "Fri · 11:00 AM", "Mon · 10:00 AM"]
        : ["Next week · any weekday"];
  return {
    event_type: type,
    url,
    suggested_slots: slots,
    channels: lead.phone ? ["email", "sms"] : ["email"],
    sms_preview: lead.phone
      ? `Hi ${firstName(lead.name)}, it's ${BUSINESS.name}. Grab a time for your ${lead.service.toLowerCase()} here: ${url}`
      : null,
    reminder_sequence: q.tier === "Nurture" ? ["+3 days", "+10 days", "+30 days"] : ["+24 hours if not booked"],
  };
}
