import { firstName, isEmail, num, obj, shortId, str, StepError, usd } from "./engine";
import type { Workflow } from "./types";

type Payment = { customer: { name: string; email: string; company: string }; plan: string; amount: number; timezone: string };
type Workspace = { workspace_id: string; url: string };

const PLANS: Record<string, { seats: number; folders: string[]; kickoffMinutes: number; host: string }> = {
  growth: { seats: 10, folders: ["01 Contracts", "02 Assets", "03 Deliverables", "04 Reporting"], kickoffMinutes: 45, host: "Senior strategist" },
  starter: { seats: 3, folders: ["01 Contracts", "02 Deliverables"], kickoffMinutes: 25, host: "Onboarding specialist" },
};
const planFor = (id: string) => (Object.hasOwn(PLANS, id) ? PLANS[id] : PLANS.starter);

/** Two business days out, skipping weekends. */
function kickoffDate(from: Date) {
  const d = new Date(from);
  for (let left = 2; left > 0; ) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDay() % 6 !== 0) left--;
  }
  return d.toISOString().slice(0, 10);
}
const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

const event = (status: string, amount: number, name: string, email: string, company: string, plan: string, timezone: string) => ({
  type: "checkout.session.completed",
  data: {
    object: {
      payment_status: status,
      amount_total: amount,
      currency: "usd",
      customer_details: { name, email },
      metadata: { company, plan, timezone },
    },
  },
});

export const onboardingWorkflow: Workflow = {
  id: "client-onboarding",
  name: "Client onboarding orchestrator",
  short: "Client onboarding",
  route: "Stripe → Workspace + kickoff",
  description: "Turn a paid checkout into a provisioned workspace, a welcome sequence and a kickoff on the calendar, with no handoff in between.",
  roi: { runsPerMonth: 30, maxRuns: 200, manualMinutes: 75, hourlyCost: 42, errorBefore: 15, errorAfter: 2, residualMinutes: 6 },
  samples: [
    { id: "growth", label: "Growth plan", payload: event("paid", 480000, "Amara Osei", "amara@fieldnotefoods.example", "Fieldnote Foods", "growth", "America/Chicago") },
    { id: "starter", label: "Starter plan", payload: event("paid", 95000, "Luca Ferri", "luca@studioferri.example", "Studio Ferri", "starter", "America/New_York") },
    { id: "unpaid", label: "Payment failed", payload: event("unpaid", 480000, "Amara Osei", "amara@fieldnotefoods.example", "Fieldnote Foods", "growth", "America/Chicago") },
  ],
  steps: [
    {
      id: "payment",
      name: "Payment received",
      app: "Stripe",
      kind: "trigger",
      icon: "card",
      description: "Reads the checkout event and stops unless the money has cleared.",
      latency: [90, 70],
      run: ({ payload }) => {
        const session = obj(obj(payload.data).object);
        const who = obj(session.customer_details);
        const meta = obj(session.metadata);
        const status = str(session.payment_status) || "missing";
        if (status !== "paid") throw new StepError(`Payment status is "${status}"`, { payment_status: status, provisioned: false });
        const email = str(who.email);
        if (!isEmail(email)) throw new StepError("customer_details.email is missing or invalid");
        const plan = str(meta.plan).toLowerCase();
        const output: Payment = {
          customer: { name: str(who.name) || "New client", email, company: str(meta.company) || str(who.name) || "New client" },
          plan: Object.hasOwn(PLANS, plan) ? plan : "starter",
          amount: num(session.amount_total) / 100,
          timezone: str(meta.timezone) || "America/New_York",
        };
        return {
          input: payload,
          output,
          summary: `${usd(output.amount)}, ${output.plan} plan`,
          log: [`checkout.session.completed for ${output.customer.company}`, `${usd(output.amount)} paid, ${output.plan} plan`],
        };
      },
    },
    {
      id: "workspace",
      name: "Provision workspace",
      app: "Notion + Google Drive",
      kind: "action",
      icon: "box",
      description: "Creates the client portal, folders and seats that match the plan.",
      latency: [980, 420],
      run: ({ outputs }) => {
        const { customer, plan } = outputs.payment as Payment;
        const { seats, folders } = planFor(plan);
        const slug = customer.company.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "client";
        const output = { workspace_id: `ws_${shortId(customer.email, 6)}`, url: `https://portal.example/${slug}`, seats, folders, invited: [customer.email] };
        return {
          input: { template: `client-${plan}`, company: customer.company, idempotency_key: customer.email },
          output,
          summary: `${folders.length} folders, ${seats} seats`,
          log: [`Workspace ${output.workspace_id} created from client-${plan}`, `${folders.length} folders shared, ${customer.email} invited`],
        };
      },
    },
    {
      id: "welcome",
      name: "Send welcome sequence",
      app: "LLM + email",
      kind: "ai",
      icon: "email",
      description: "Personalizes the first email and schedules the rest of the sequence.",
      latency: [820, 300],
      promptOverhead: 460,
      run: ({ outputs, now }) => {
        const { customer, plan } = outputs.payment as Payment;
        const { url } = outputs.workspace as Workspace;
        const subject = `Welcome aboard, ${firstName(customer.name)}`;
        const body = [
          `Hi ${firstName(customer.name)},`,
          `Your payment went through and the ${customer.company} workspace is ready: ${url}`,
          `One thing to do before we meet: upload your brand files and any process docs. Your kickoff is a ${planFor(plan).kickoffMinutes}-minute call on ${longDate(kickoffDate(now))}.`,
          "The onboarding team",
        ].join("\n\n");
        return {
          input: { template: "welcome_v4", customer, plan, workspace_url: url },
          output: {
            sent: { to: customer.email, subject, message_id: `em_${shortId(customer.email + plan, 6)}` },
            scheduled: [
              { day: 1, email: "Asset checklist" },
              { day: 3, email: "Meet your team" },
              { day: 7, email: "First-week check-in" },
            ],
          },
          summary: "1 sent, 3 scheduled",
          log: [`Welcome email sent to ${customer.email}`, "3 follow-ups scheduled for days 1, 3 and 7"],
          preview: { channel: `Email to ${customer.email}`, title: subject, body },
        };
      },
    },
    {
      id: "kickoff",
      name: "Schedule kickoff",
      app: "Google Calendar",
      kind: "action",
      icon: "booking",
      description: "Holds the first open slot two business days out, in the client's timezone.",
      latency: [310, 160],
      run: ({ outputs, now }) => {
        const { customer, plan, timezone } = outputs.payment as Payment;
        const { url } = outputs.workspace as Workspace;
        const { kickoffMinutes, host } = planFor(plan);
        const date = kickoffDate(now);
        return {
          input: { attendees: [customer.email], host, duration_minutes: kickoffMinutes, timezone, earliest: "2 business days" },
          output: { event_id: `cal_${shortId(customer.email + date, 6)}`, date, start_time: "10:00", timezone, duration_minutes: kickoffMinutes, host, agenda_url: `${url}/kickoff` },
          summary: `${longDate(date).replace(/^(\w{3})\w*, (\w{3})\w*/, "$1, $2")}, 10:00 AM`,
          log: [`Kickoff held ${date} 10:00 ${timezone} with ${host}`, "Invite sent, agenda attached"],
        };
      },
    },
  ],
};
