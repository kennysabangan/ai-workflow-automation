import { firstName, requireFields, shortId, str } from "./engine";
import type { Workflow } from "./types";

type Intent = "billing" | "outage" | "how_to" | "cancellation" | "other";
type Classified = { intent: Intent; intent_confidence: number; sentiment: "negative" | "neutral" | "positive"; sentiment_score: number; evidence: string[] };
type Article = { id: string; title: string; answer: string; keywords: string[] };
type Lookup = { matches: { id: string; title: string; relevance: number }[]; best: { id: string; title: string; answer: string } | null };
type Draft = { grounded: boolean };

const INTENTS: Record<Exclude<Intent, "other">, string[]> = {
  billing: ["charge", "charged", "invoice", "refund", "billing", "payment", "receipt"],
  outage: ["down", "outage", "error", "500", "broken", "failing", "crash", "offline"],
  how_to: ["how", "where", "export", "set up", "connect", "configure", "add"],
  cancellation: ["cancel", "close my account", "switching", "unsubscribe"],
};
const NEGATIVE = ["twice", "again", "frustrated", "unacceptable", "still", "angry", "losing", "third time", "ridiculous", "urgent"];
const POSITIVE = ["thanks", "thank you", "love", "great", "appreciate"];

const KB: Article[] = [
  { id: "KB-112", title: "Duplicate charges and refunds", answer: "Duplicate charges are reversed in full. The refund reaches your card in 5 to 10 business days.", keywords: ["charge", "charged", "twice", "refund", "duplicate", "payment"] },
  { id: "KB-204", title: "Exporting reports to CSV", answer: "Open Reports, choose a date range, then select Export and pick CSV. Large exports arrive by email.", keywords: ["export", "csv", "report", "reports", "download"] },
  { id: "KB-310", title: "Checking and reporting an outage", answer: "Our on-call engineer has your report. Live updates are posted on the status page every 15 minutes.", keywords: ["down", "outage", "error", "500", "failing", "offline"] },
  { id: "KB-118", title: "Changing or cancelling a plan", answer: "You can change or cancel under Settings, then Plan. Access continues until the end of the paid period.", keywords: ["cancel", "plan", "downgrade", "close"] },
];

const INTENT_WEIGHT: Record<Intent, number> = { outage: 3, cancellation: 2, billing: 1, how_to: 0, other: 0 };
const QUEUE: Record<Intent, string> = { billing: "Billing", outage: "On-call engineering", how_to: "Support", cancellation: "Retention", other: "Support" };
const SLA_MINUTES = { P1: 15, P2: 60, P3: 240, P4: 1440 };

const words = (text: string) => ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
const hits = (text: string, terms: string[]) => terms.filter((t) => text.includes(` ${t} `));
const ticketText = (p: Record<string, unknown>) => words(`${str(p.subject)} ${str(p.body)}`);

export const supportWorkflow: Workflow = {
  id: "support-triage",
  name: "Support ticket triage & auto-draft",
  short: "Support triage",
  route: "Help desk → Draft + routing",
  description: "Classify a new ticket, find the matching help article, draft a grounded reply and route it at the right priority.",
  roi: { runsPerMonth: 900, maxRuns: 4000, manualMinutes: 7, hourlyCost: 28, errorBefore: 12, errorAfter: 3, residualMinutes: 1.5 },
  samples: [
    {
      id: "billing",
      label: "Upset, billing",
      payload: {
        ticket_id: "T-58213",
        customer: "Marisol Vega",
        plan: "business",
        subject: "Charged twice this month",
        body: "I was charged twice for our March subscription. This is the second month and I'm frustrated. Please refund the duplicate payment.",
      },
    },
    {
      id: "howto",
      label: "How-to question",
      payload: { ticket_id: "T-58220", customer: "Owen Blake", plan: "starter", subject: "Export to CSV?", body: "Hi, how do I export a report to CSV? Thanks!" },
    },
    {
      id: "outage",
      label: "Outage report",
      payload: {
        ticket_id: "T-58231",
        customer: "Priya Raman",
        plan: "enterprise",
        subject: "API down, 500 on every call",
        body: "The API has been down for 20 minutes and every call returns a 500 error. We are losing orders, this is urgent.",
      },
    },
  ],
  steps: [
    {
      id: "ticket",
      name: "New ticket",
      app: "Zendesk / Intercom",
      kind: "trigger",
      icon: "webhook",
      description: "Fires when a customer opens a ticket.",
      latency: [70, 60],
      run: ({ payload }) => {
        requireFields(payload, ["customer", "body"]);
        return {
          input: payload,
          output: { ticket_id: str(payload.ticket_id) || `T-${shortId(str(payload.body), 5)}`, plan: str(payload.plan, "starter") || "starter", characters: str(payload.body).length },
          summary: str(payload.subject) || "Ticket accepted",
          log: [`Ticket from ${str(payload.customer)} on the ${str(payload.plan) || "starter"} plan`],
        };
      },
    },
    {
      id: "classify",
      name: "Intent & sentiment",
      app: "LLM, structured output",
      kind: "ai",
      icon: "sparkle",
      description: "Labels what the customer wants and how they feel, with the words that decided it.",
      latency: [480, 220],
      promptOverhead: 410,
      run: ({ payload }) => {
        const text = ticketText(payload);
        const ranked = (Object.entries(INTENTS) as [Intent, string[]][]).map(([intent, terms]) => ({ intent, found: hits(text, terms) })).sort((a, b) => b.found.length - a.found.length);
        const top = ranked[0];
        const [neg, pos] = [hits(text, NEGATIVE), hits(text, POSITIVE)];
        const score = Math.max(-1, Math.min(1, (pos.length - neg.length) * 0.35));
        const output: Classified = {
          intent: top.found.length ? top.intent : "other",
          intent_confidence: top.found.length ? Math.min(0.97, 0.62 + 0.11 * (top.found.length - ranked[1].found.length)) : 0.3,
          sentiment: score < -0.2 ? "negative" : score > 0.2 ? "positive" : "neutral",
          sentiment_score: Math.round(score * 100) / 100,
          evidence: [...top.found, ...neg, ...pos],
        };
        return {
          input: { subject: str(payload.subject), body: str(payload.body), labels: [...Object.keys(INTENTS), "other"] },
          output,
          summary: `${output.intent.replace("_", "-")}, ${output.sentiment}`,
          log: [`Intent ${output.intent} at ${output.intent_confidence.toFixed(2)}`, `Sentiment ${output.sentiment} (${output.sentiment_score.toFixed(2)})`],
        };
      },
    },
    {
      id: "kb",
      name: "Knowledge base lookup",
      app: "Vector search",
      kind: "action",
      icon: "search",
      description: "Ranks help articles so the draft quotes policy instead of guessing.",
      latency: [130, 110],
      run: ({ payload, outputs }) => {
        const text = ticketText(payload);
        const ranked = KB.map((a) => ({ a, relevance: Math.min(0.96, hits(text, a.keywords).length * 0.24) }))
          .filter((r) => r.relevance > 0)
          .sort((x, y) => y.relevance - x.relevance);
        const best = ranked[0]?.a;
        const output: Lookup = {
          matches: ranked.map(({ a, relevance }) => ({ id: a.id, title: a.title, relevance })),
          best: best ? { id: best.id, title: best.title, answer: best.answer } : null,
        };
        return {
          input: { query: str(payload.subject), filter: { intent: (outputs.classify as Classified).intent }, top_k: 3 },
          output,
          summary: best ? `${best.id}, ${best.title}` : "No matching article",
          log: [best ? `${ranked.length} of ${KB.length} articles matched, best ${best.id}` : "No article matched. The draft will ask for details."],
        };
      },
    },
    {
      id: "reply",
      name: "Draft reply",
      app: "LLM, grounded text",
      kind: "ai",
      icon: "email",
      description: "Writes a reply that only states what the matched article says.",
      latency: [760, 280],
      promptOverhead: 520,
      run: ({ payload, outputs }) => {
        const { sentiment, intent } = outputs.classify as Classified;
        const { best } = outputs.kb as Lookup;
        const opener = sentiment === "negative" ? "I'm sorry about this, and thank you for the clear details." : "Thanks for writing in.";
        const body = [
          `Hi ${firstName(str(payload.customer))},`,
          `${opener} ${best ? best.answer : "I want to get this right, so a teammate is reading your message now. Could you share a screenshot or the steps you took?"}`,
          intent === "billing" && best ? "I've passed this to our billing team to confirm the amount before anything is sent back to you." : "Reply here if anything is still unclear.",
          "Customer support",
        ].join("\n\n");
        return {
          input: { tone: sentiment === "negative" ? "empathetic, direct" : "friendly, brief", source: best?.id ?? null, ticket: str(payload.body) },
          output: { grounded: !!best, citations: best ? [best.id] : [], reply: body } satisfies Draft & Record<string, unknown>,
          summary: best ? `Draft cites ${best.id}` : "Draft asks for details",
          log: [best ? `Draft grounded in ${best.id}` : "No source available. Draft makes no policy claims."],
          preview: { channel: "Draft reply", title: `Re: ${str(payload.subject) || "your message"}`, body },
        };
      },
    },
    // #region routing-step
    {
      id: "route",
      name: "Priority routing",
      app: "Help desk + Slack",
      kind: "logic",
      icon: "route",
      description: "Sets priority from plan, intent and mood. Risky replies wait for an agent.",
      latency: [90, 80],
      run: ({ payload, outputs }) => {
        const ticket = outputs.classify as Classified;
        const { grounded } = outputs.reply as Draft;
        const plan = str(payload.plan).toLowerCase() || "starter";

        const urgency =
          INTENT_WEIGHT[ticket.intent] +
          (ticket.sentiment === "negative" ? 1 : 0) +
          (plan === "enterprise" ? 2 : plan === "business" ? 1 : 0);
        const priority = urgency >= 5 ? "P1" : urgency >= 3 ? "P2" : urgency >= 1 ? "P3" : "P4";
        const queue = QUEUE[ticket.intent];
        const minutes = SLA_MINUTES[priority];

        // Only easy questions with a cited answer may send themselves.
        const autoSend =
          ticket.intent === "how_to" &&
          ticket.sentiment !== "negative" &&
          ticket.intent_confidence >= 0.7 &&
          grounded;

        return {
          input: { ...ticket, plan, grounded },
          output: {
            priority,
            queue,
            first_response_sla_minutes: minutes,
            delivery: autoSend ? "send_automatically" : "hold_for_agent_review",
          },
          summary: `${priority} to ${queue}`,
          log: [
            `Routed ${priority} to ${queue}, first response due in ${minutes} min`,
            autoSend ? "Low risk and grounded: reply sent" : "Reply held for agent review",
          ],
        };
      },
    },
    // #endregion
  ],
};
