import { getEvent } from "./apps";
import { defaultConfig, runSteps } from "./engine";
import type { Data, Step, Zap, ZapRun } from "./types";

export type Template = { id: string; name: string; description: string; category: string; steps: Step[] };

function build(id: string, specs: [app: string, event: string, config?: Data][]): Step[] {
  const steps: Step[] = [];
  specs.forEach(([app, eventId, config], i) => {
    const event = getEvent(app, eventId);
    if (!event) throw new Error(`Unknown event ${app}.${eventId}`);
    const available = Object.keys(runSteps(steps).data);
    steps.push({ id: `${id}-${i + 1}`, app, event: eventId, on: true, config: { ...defaultConfig(event, available), ...config } });
  });
  return steps;
}

export const TEMPLATES: Template[] = [
  {
    id: "lead",
    name: "New Lead → Instant Follow-Up",
    description: "Score every form entry, save the contact and tell your sales team right away.",
    category: "Sales",
    steps: build("lead", [
      ["typeform", "new_entry"],
      ["openai", "score_lead"],
      ["hubspot", "upsert_contact"],
      ["slack", "channel_message", { channel: "#sales", message: "New lead: {{Name}} from {{Company}}\nScore: {{Score}}\n{{Summary}}" }],
    ]),
  },
  {
    id: "invoice",
    name: "Invoice PDF → Accounting",
    description: "Read invoices from your inbox and create the bill without any typing.",
    category: "Finance",
    steps: build("invoice", [
      ["gmail", "new_attachment"],
      ["openai", "read_invoice"],
      ["quickbooks", "create_bill"],
      ["slack", "channel_message", { channel: "#finance", message: "New bill from {{Vendor}} for {{Total}}, due {{Due date}}.\nNeeds a second look: {{Needs a second look}}" }],
    ]),
  },
  {
    id: "support",
    name: "Support Email → Smart Reply",
    description: "Sort each support email, open a ticket and answer the customer.",
    category: "Support",
    steps: build("support", [
      ["gmail", "new_email"],
      ["openai", "sort_email"],
      ["zendesk", "create_ticket"],
      ["gmail", "send_email", { subject: "Re: {{Subject}}", body: "{{Draft reply}}" }],
    ]),
  },
  {
    id: "onboarding",
    name: "New Client → Onboarding",
    description: "Welcome each new client and set up their page as soon as they pay.",
    category: "Operations",
    steps: build("onboarding", [
      ["stripe", "new_payment"],
      ["openai", "welcome"],
      ["notion", "create_page", { title: "{{Company}} onboarding", content: "Client: {{Name}}\nPlan: {{Plan}}\nEmail: {{Email}}" }],
      ["gmail", "send_email", { subject: "Welcome, {{Company}}", body: "{{Welcome note}}" }],
    ]),
  },
  {
    id: "booking",
    name: "New Booking → Reminder Email",
    description: "Confirm each booking by email and add a prep card for your team.",
    category: "Operations",
    steps: build("booking", [
      ["calendly", "new_booking"],
      ["gmail", "send_email", { subject: "You are booked for {{Date}}", body: "Hi {{Name}},\n\nYou are all set for {{Date}}. We look forward to speaking with you." }],
      ["trello", "create_card", { list: "This week", title: "Prepare for {{Name}}, {{Date}}", details: "{{Notes}}" }],
    ]),
  },
  {
    id: "newsletter",
    name: "Form Signup → Mailing List",
    description: "Add new signups to Mailchimp and keep a copy in a spreadsheet.",
    category: "Marketing",
    steps: build("newsletter", [
      ["typeform", "new_entry", { form: "Newsletter signup" }],
      ["mailchimp", "add_subscriber"],
      ["googlesheets", "add_row"],
    ]),
  },
  {
    id: "payment-log",
    name: "New Payment → Sales Log",
    description: "Record every payment in a spreadsheet and share the good news.",
    category: "Finance",
    steps: build("payment-log", [
      ["stripe", "new_payment"],
      ["googlesheets", "add_row", { sheet: "Payments", b: "{{Amount}}" }],
      ["slack", "channel_message", { channel: "#sales", message: "{{Company}} just paid {{Amount}} for the {{Plan}} plan." }],
    ]),
  },
  {
    id: "email-task",
    name: "Important Email → To-Do Card",
    description: "Turn emails that need an answer into a short summary on your board.",
    category: "Support",
    steps: build("email-task", [
      ["gmail", "new_email", { label: "Inbox" }],
      ["openai", "summarize"],
      ["trello", "create_card", { title: "Reply to {{Name}}: {{Subject}}", details: "{{Summary}}" }],
    ]),
  },
];

const fromTemplate = (id: string, on: boolean, runs: number, lastRun: number): Zap => {
  const t = TEMPLATES.find((x) => x.id === id)!;
  return { id, name: t.name, on, runs, lastRun, steps: t.steps };
};

export const SEED_ZAPS: Zap[] = [
  fromTemplate("lead", true, 50, 120),
  fromTemplate("invoice", true, 52, 185),
  fromTemplate("support", true, 318, 14),
  fromTemplate("onboarding", true, 8, 1560),
  fromTemplate("booking", false, 0, 44640),
  fromTemplate("newsletter", false, 0, 90720),
];

/** 428 runs with 3 actions each, and the minutes those runs would have taken by hand (about 41 hours). */
export const SEED_TOTALS = { tasks: 1284, minutes: 2460 };

const HISTORY: [zap: string, minutesAgo: number, sample?: Data][] = [
  ["support", 14],
  ["support", 58, { Name: "Alice Romero", Email: "alice@romeroflorist.example", Subject: "Where is my order?", Message: "My package was due on Monday. Do you have a tracking link?" }],
  ["lead", 120],
  ["support", 141, { Name: "Greg Tanaka", Email: "greg@tanakacycles.example", Subject: "Password not working", Message: "I reset my password but I still cannot log in." }],
  ["invoice", 185],
  ["lead", 310, { Name: "Sam Okafor", Company: "Okafor Roofing", Email: "sam@okaforroofing.example", Budget: "$6,500", Message: "Looking for a quote on a booking page." }],
  ["support", 395, { Name: "Nina Cole", Email: "nina@colecatering.example", Subject: "Can I add a teammate?", Message: "I would like to give my assistant access." }],
  ["invoice", 1330, { Vendor: "Summit Freight", "Invoice number": "SF-881", Amount: "$6,215.50", "Due date": "January 8", "File name": "summit-freight-881.pdf" }],
  ["lead", 1445, { Name: "Rosa Delgado", Company: "Delgado Interiors", Email: "rosa@delgadointeriors.example", Budget: "$18,000", Message: "We open a second showroom soon and need help with leads." }],
  ["onboarding", 1560],
  ["support", 1622, { Name: "Tom Fisher", Email: "tom@fishermarine.example", Subject: "Please cancel my plan", Message: "We are closing for the winter and need to cancel." }],
  ["invoice", 2890, { Vendor: "Cedar Cloud Hosting", "Invoice number": "10392", Amount: "$349.00", "Due date": "January 1", "File name": "cedar-cloud-10392.pdf" }],
  ["lead", 3055, { Name: "Ben Adler", Company: "Adler Plumbing", Email: "ben.adler@gmail.com", Budget: "$1,200", Message: "Just comparing options for now." }],
  ["onboarding", 5820, { Name: "Luis Ferreira", Company: "Ferreira Landscaping", Email: "luis@ferreiraland.example", Amount: "$1,150", Plan: "Starter" }],
];

export const SEED_RUNS: ZapRun[] = HISTORY.map(([zapId, minutesAgo, sample], i) => {
  const zap = SEED_ZAPS.find((z) => z.id === zapId)!;
  const [first, ...rest] = zap.steps;
  return {
    id: `run-${i + 1}`,
    zapId,
    zapName: zap.name,
    minutesAgo,
    steps: runSteps([{ ...first, config: { ...first.config, ...sample } }, ...rest]).results,
  };
});
