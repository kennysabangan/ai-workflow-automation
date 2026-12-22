import type { AppDef, Data, EventDef, Field } from "./types";

const money = (text: string) => {
  const n = parseFloat(text.replace(/[^0-9.]/g, "")) || 0;
  return /\d\s*k\b/i.test(text) ? n * 1000 : n;
};
const usd = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const or = (value: string | undefined, fallback: string) => value?.trim() || fallback;
const firstName = (name: string) => or(name, "there").split(/\s+/)[0];
const firstSentence = (text: string) => {
  const s = text.trim().split(/(?<=[.!?])\s/)[0];
  return s.length > 140 ? `${s.slice(0, 137).trimEnd()}...` : s;
};

const select = (key: string, label: string, options: string[], help?: string): Field => ({ key, label, type: "select", options, value: options[0], help });
const sample = (label: string, value: string, long = false): Field => ({ key: label, label, type: long ? "textarea" : "text", value, sample: true });
const tokens = (key: string, label: string, value: string, help?: string): Field => ({ key, label, type: "tokens", value, help });
const long = (key: string, label: string, value: string, help?: string): Field => ({ key, label, type: "tokens-long", value, help });

function trigger(
  id: string,
  label: string,
  title: string,
  noun: string,
  setup: Field,
  samples: Field[],
  say: (c: Data) => [line: string, sentence: string],
): EventDef {
  return {
    id,
    kind: "trigger",
    label,
    title,
    noun,
    minutes: 0,
    fields: [setup, ...samples],
    run: (c) => {
      const [line, sentence] = say(c);
      return { line, sentence, output: Object.fromEntries(samples.map((f) => [f.label, c[f.key] ?? ""])) };
    },
  };
}

function action(id: string, label: string, title: string, minutes: number, fields: Field[], run: EventDef["run"]): EventDef {
  return { id, kind: "action", label, title, minutes, fields, run };
}

const leadSamples = [
  sample("Name", "Dana Whitlock"),
  sample("Company", "Northfield Logistics"),
  sample("Email", "dana@northfield.example"),
  sample("Budget", "$25,000"),
  sample("Message", "We need to replace our quoting spreadsheet this month. Can someone call me?", true),
];

/* ---------- The AI steps. Simple rules, so the same sample always gives the same answer. ---------- */

function scoreLead(c: Data) {
  const name = or(c.name, "This lead");
  const company = or(c.company, "an unnamed company");
  const budget = money(c.budget);
  const target = money(c.target);
  let score = 40;
  score += budget >= target ? 35 : budget >= target / 2 ? 20 : budget > 0 ? 8 : 0;
  if (/@/.test(c.email) && !/@(gmail|yahoo|hotmail|outlook)\./i.test(c.email)) score += 10;
  if (/\b(asap|urgent|today|tomorrow|soon|this (week|month))\b/i.test(c.message)) score += 7;
  if (/\b(call|meet|demo|quote)\b/i.test(c.message) && budget < target) score += 5;
  const fit = score >= 80 ? "great fit" : score >= 60 ? "good fit" : "not a strong fit";
  const wants = c.message.trim() ? ` They wrote: "${firstSentence(c.message)}"` : "";
  return {
    line: `Scored ${score}/100, ${fit}`,
    sentence: `Scored ${name} ${score} out of 100, ${fit}.`,
    output: {
      Score: `${score}/100`,
      Fit: fit[0].toUpperCase() + fit.slice(1),
      Summary: `${name} from ${company}${budget ? ` has a budget of ${usd(budget)}` : " did not share a budget"}.${wants}`,
    },
  };
}

function readInvoice(c: Data) {
  const vendor = or(c.vendor, "the vendor");
  const amount = usd(money(c.amount));
  const category = /print|paper|office/i.test(vendor)
    ? "Office supplies"
    : /freight|logistic|ship/i.test(vendor)
      ? "Shipping"
      : /cloud|software|host/i.test(vendor)
        ? "Software"
        : "General expenses";
  const review = money(c.amount) > money(c.limit) ? "Yes" : "No";
  return {
    line: `Read ${amount} from ${vendor}`,
    sentence: `Read invoice ${or(c.number, "with no number")} from ${vendor} for ${amount}.`,
    output: { Total: amount, Category: category, "Needs a second look": review },
  };
}

function sortEmail(c: Data) {
  const text = `${c.subject} ${c.message}`;
  const topic = /refund|invoice|charge|billing|payment/i.test(text)
    ? "Billing"
    : /cancel/i.test(text)
      ? "Cancellation"
      : /deliver|shipping|tracking|package|order/i.test(text)
        ? "Order"
        : /broken|error|log ?in|password|not working|crash/i.test(text)
          ? "Technical help"
          : "General question";
  const urgent = /urgent|asap|today|immediately|still|twice|frustrat/i.test(text);
  const next: Record<string, string> = {
    Billing: "I am checking the charge on your account now and will put it right.",
    Cancellation: "I can take care of that for you. I will confirm the details shortly.",
    Order: "I am checking where your order is and will send you an update shortly.",
    "Technical help": "I am looking into this with our support team and will send you the fix.",
    "General question": "I am finding the right answer for you now.",
  };
  const casual = c.tone === "Friendly";
  const about = c.subject.trim() ? ` about "${c.subject.trim()}"` : "";
  return {
    line: `Sorted as ${topic.toLowerCase()}, reply drafted`,
    sentence: `Sorted the email from ${or(c.name, "the customer")} as ${topic.toLowerCase()} and drafted a reply.`,
    output: {
      Topic: topic,
      Priority: urgent ? "High" : "Normal",
      "Draft reply": `${casual ? "Hi" : "Hello"} ${firstName(c.name)},\n\nThank you for writing to us${about}. ${next[topic]}\n\n${casual ? "Talk soon," : "Kind regards,"}\nThe support team`,
    },
  };
}

function welcomeNote(c: Data) {
  const company = or(c.company, "your team");
  const casual = c.tone === "Friendly";
  return {
    line: `Wrote a welcome note for ${firstName(c.name)}`,
    sentence: `Wrote a welcome note for ${or(c.name, "the new client")} at ${company}.`,
    output: {
      "Welcome note": `${casual ? "Hi" : "Hello"} ${firstName(c.name)},\n\nWelcome aboard! We are ${casual ? "so happy" : "pleased"} to be working with ${company}${c.plan.trim() ? ` on the ${c.plan.trim()} plan` : ""}. Your kickoff call is the next step. Pick any time that suits you.\n\n${or(c.signoff, "The team")}`,
    },
  };
}

function summarize(c: Data) {
  const text = or(c.text, "Nothing to summarize yet.");
  const lines = text.split("\n").filter(Boolean);
  const summary = c.length === "One sentence" ? firstSentence(lines.join(", ")) : lines.slice(0, 4).join("\n");
  return { line: "Wrote a short summary", sentence: "Read the details and wrote a short summary.", output: { Summary: summary } };
}

/* ---------- The app catalogue ---------- */

export const APPS: AppDef[] = [
  {
    id: "typeform",
    name: "Typeform",
    category: "Forms",
    description: "Start a Zap when someone fills out your form.",
    color: "#262627",
    events: [
      trigger("new_entry", "New Entry", "New Form Entry in Typeform", "lead", select("form", "Form", ["Website contact form", "Quote request form", "Newsletter signup"]), leadSamples, (c) => [
        `New entry from ${or(c.Name, "a visitor")}`,
        `${or(c.Name, "A visitor")}${c.Company.trim() ? ` from ${c.Company.trim()}` : ""} filled out your ${c.form.toLowerCase()}.`,
      ]),
    ],
  },
  {
    id: "gmail",
    name: "Gmail",
    category: "Email",
    description: "React to new emails, or send them for you.",
    color: "#EA4335",
    events: [
      trigger(
        "new_attachment",
        "New Attachment",
        "New Attachment in Gmail",
        "invoice",
        select("label", "Look in this folder", ["Invoices", "Inbox", "Receipts"]),
        [sample("Vendor", "Harbor Print Co."), sample("Invoice number", "2047"), sample("Amount", "$1,840.00"), sample("Due date", "January 15"), sample("File name", "harbor-invoice-2047.pdf")],
        (c) => [`Found ${or(c["File name"], "a new file")}`, `${or(c.Vendor, "A vendor")} emailed you ${or(c["File name"], "a new file")}.`],
      ),
      trigger(
        "new_email",
        "New Email",
        "New Email in Gmail",
        "email",
        select("label", "Look in this folder", ["Support", "Inbox", "Sales"]),
        [
          sample("Name", "Marcus Bell"),
          sample("Email", "marcus@bellandsons.example"),
          sample("Subject", "I was charged twice"),
          sample("Message", "Hi, my card was charged twice for this month. Can you send one payment back?", true),
        ],
        (c) => [`New email from ${or(c.Name, "a customer")}`, `${or(c.Name, "A customer")} emailed you about "${or(c.Subject, "no subject")}".`],
      ),
      action(
        "send_email",
        "Send Email",
        "Send email in Gmail",
        2,
        [tokens("to", "To", "{{Email}}"), tokens("subject", "Subject", "Thanks for getting in touch"), long("body", "Message", "Hi {{Name}},\n\nThank you for reaching out. We will reply soon.")],
        (c) => ({
          line: `Sent to ${or(c.to, "your contact")}`,
          sentence: `Sent the email "${or(c.subject, "No subject")}" to ${or(c.to, "your contact")}.`,
          output: { "Sent to": c.to, "Email subject": c.subject, "Email text": c.body },
        }),
      ),
    ],
  },
  {
    id: "stripe",
    name: "Stripe",
    category: "Payments",
    description: "Start a Zap when a customer pays you.",
    color: "#635BFF",
    events: [
      trigger(
        "new_payment",
        "New Payment",
        "New Payment in Stripe",
        "payment",
        select("account", "Stripe account", ["Main account", "Online store"]),
        [sample("Name", "Priya Raman"), sample("Company", "Juniper Dental"), sample("Email", "priya@juniperdental.example"), sample("Amount", "$2,400"), sample("Plan", "Growth")],
        (c) => [`${or(c.Amount, "A payment")} from ${or(c.Company, or(c.Name, "a client"))}`, `${or(c.Name, "A client")}${c.Company.trim() ? ` from ${c.Company.trim()}` : ""} paid ${or(c.Amount, "you")}.`],
      ),
    ],
  },
  {
    id: "googlecalendar",
    name: "Google Calendar",
    category: "Scheduling",
    description: "React to new events or add them to your calendar.",
    color: "#4285F4",
    events: [
      trigger(
        "new_event",
        "New Event",
        "New Event in Google Calendar",
        "event",
        select("calendar", "Calendar", ["Work", "Team", "Bookings"]),
        [sample("Event", "Kickoff call"), sample("Name", "Owen Hart"), sample("Email", "owen@hartbuilders.example"), sample("Date", "Thursday at 2:00 PM")],
        (c) => [`${or(c.Event, "New event")}, ${or(c.Date, "no date yet")}`, `${or(c.Event, "A new event")} was added for ${or(c.Date, "a later date")}.`],
      ),
      action(
        "create_event",
        "Create Event",
        "Create event in Google Calendar",
        3,
        [select("calendar", "Calendar", ["Work", "Team", "Bookings"]), tokens("name", "Event name", "Call with {{Name}}"), select("when", "When", ["Next business day, 10:00 AM", "In 2 days, 2:00 PM", "Next Monday, 9:00 AM"])],
        (c) => ({ line: `Added to your ${c.calendar} calendar`, sentence: `Added "${or(c.name, "New event")}" to your ${c.calendar} calendar.`, output: { "Event name": c.name, "Event time": c.when } }),
      ),
    ],
  },
  {
    id: "calendly",
    name: "Calendly",
    category: "Scheduling",
    description: "Start a Zap when someone books a time with you.",
    color: "#006BFF",
    events: [
      trigger(
        "new_booking",
        "New Booking",
        "New Booking in Calendly",
        "booking",
        select("type", "Meeting type", ["30 minute intro call", "Site visit", "Project review"]),
        [sample("Name", "Owen Hart"), sample("Email", "owen@hartbuilders.example"), sample("Date", "Thursday at 2:00 PM"), sample("Notes", "Wants to talk about a kitchen remodel.", true)],
        (c) => [`${or(c.Name, "Someone")} booked ${or(c.Date, "a time")}`, `${or(c.Name, "Someone")} booked a ${c.type.toLowerCase()} for ${or(c.Date, "a later date")}.`],
      ),
    ],
  },
  {
    id: "openai",
    name: "OpenAI",
    category: "AI",
    description: "Let AI read, sort, score and write for you.",
    color: "#201515",
    events: [
      action(
        "score_lead",
        "Score a Lead",
        "Score the lead with AI",
        6,
        [
          select("target", "A great lead has a budget of at least", ["$10,000", "$5,000", "$20,000", "$50,000"]),
          tokens("name", "Lead name", "{{Name}}"),
          tokens("company", "Company", "{{Company}}"),
          tokens("email", "Email", "{{Email}}"),
          tokens("budget", "Budget", "{{Budget}}"),
          long("message", "What they wrote", "{{Message}}"),
        ],
        scoreLead,
      ),
      action(
        "read_invoice",
        "Read an Invoice",
        "Read the invoice details with AI",
        4,
        [tokens("vendor", "Vendor", "{{Vendor}}"), tokens("number", "Invoice number", "{{Invoice number}}"), tokens("amount", "Amount", "{{Amount}}"), select("limit", "Ask me to check bills over", ["$5,000", "$1,000", "$10,000"])],
        readInvoice,
      ),
      action(
        "sort_email",
        "Sort an Email and Draft a Reply",
        "Sort the email and draft a reply with AI",
        1,
        [select("tone", "Reply style", ["Friendly", "Formal"]), tokens("name", "Customer name", "{{Name}}"), tokens("subject", "Subject", "{{Subject}}"), long("message", "Email to read", "{{Message}}")],
        sortEmail,
      ),
      action(
        "welcome",
        "Write a Welcome Note",
        "Write a welcome note with AI",
        6,
        [
          select("tone", "Writing style", ["Friendly", "Formal"]),
          tokens("name", "Client name", "{{Name}}"),
          tokens("company", "Company", "{{Company}}"),
          tokens("plan", "Plan", "{{Plan}}"),
          tokens("signoff", "Sign off as", "The Brightline Studio team"),
        ],
        welcomeNote,
      ),
      action("summarize", "Write a Summary", "Write a summary with AI", 3, [select("length", "Length", ["One sentence", "Short list"]), long("text", "Text to summarize", "{{Message}}")], summarize),
    ],
  },
  {
    id: "hubspot",
    name: "HubSpot",
    category: "Sales",
    description: "Keep contacts and deals up to date.",
    color: "#FF7A59",
    events: [
      action(
        "upsert_contact",
        "Create or Update Contact",
        "Create or update contact in HubSpot",
        4,
        [tokens("name", "Contact name", "{{Name}}"), tokens("company", "Company", "{{Company}}"), tokens("email", "Email", "{{Email}}"), select("list", "Add to list", ["New leads", "Customers", "Newsletter"])],
        (c) => ({
          line: "Added to HubSpot as a new contact",
          sentence: `Added ${or(c.name, "the contact")} to HubSpot as a new contact.`,
          output: { Contact: c.name, "Contact email": c.email, List: c.list },
        }),
      ),
      action(
        "create_deal",
        "Create Deal",
        "Create deal in HubSpot",
        3,
        [tokens("name", "Deal name", "{{Company}}"), tokens("amount", "Amount", "{{Budget}}"), select("stage", "Stage", ["New", "Qualified", "Proposal sent"])],
        (c) => ({ line: `Deal created in ${c.stage}`, sentence: `Created the deal "${or(c.name, "New deal")}" in the ${c.stage} stage.`, output: { Deal: c.name, "Deal stage": c.stage } }),
      ),
    ],
  },
  {
    id: "slack",
    name: "Slack",
    category: "Team chat",
    description: "Tell your team the moment something happens.",
    color: "#611F69",
    events: [
      action(
        "channel_message",
        "Send Channel Message",
        "Send channel message in Slack",
        2,
        [select("channel", "Send alert to channel", ["#sales", "#support", "#finance", "#general"]), long("message", "Message", "New update: {{Name}}, {{Email}}")],
        (c) => ({ line: `Posted to ${c.channel}`, sentence: `Posted your message to ${c.channel} in Slack.`, output: { Channel: c.channel, "Message sent": c.message } }),
      ),
      action(
        "direct_message",
        "Send Direct Message",
        "Send direct message in Slack",
        2,
        [select("person", "Send to", ["Kenneth", "Sales lead", "Office manager"]), long("message", "Message", "New update: {{Name}}, {{Email}}")],
        (c) => ({ line: `Message sent to ${c.person}`, sentence: `Sent a direct message to ${c.person} in Slack.`, output: { "Sent to": c.person, "Message sent": c.message } }),
      ),
    ],
  },
  {
    id: "quickbooks",
    name: "QuickBooks",
    category: "Accounting",
    description: "Create bills without typing them in.",
    color: "#2CA01C",
    events: [
      action(
        "create_bill",
        "Create Bill",
        "Create bill in QuickBooks",
        3,
        [tokens("vendor", "Vendor", "{{Vendor}}"), tokens("amount", "Amount", "{{Amount}}"), tokens("due", "Due date", "{{Due date}}"), tokens("category", "Category", "{{Category}}")],
        (c) => ({
          line: `Bill created for ${or(c.amount, "$0")}`,
          sentence: `Created a ${or(c.amount, "$0")} bill for ${or(c.vendor, "the vendor")}, due ${or(c.due, "on receipt")}.`,
          output: { "Bill for": c.vendor, "Bill amount": c.amount, "Bill due": c.due, "Bill category": c.category },
        }),
      ),
    ],
  },
  {
    id: "zendesk",
    name: "Zendesk",
    category: "Support",
    description: "Turn customer emails into tickets.",
    color: "#03363D",
    events: [
      action(
        "create_ticket",
        "Create Ticket",
        "Create ticket in Zendesk",
        1,
        [tokens("subject", "Subject", "{{Subject}}"), tokens("customer", "Customer", "{{Name}}"), tokens("priority", "Priority", "{{Priority}}"), long("message", "Details", "{{Message}}")],
        (c) => ({
          line: `Ticket opened for ${or(c.customer, "the customer")}`,
          sentence: `Opened a ticket for ${or(c.customer, "the customer")}: "${or(c.subject, "No subject")}".`,
          output: { Ticket: c.subject, "Ticket priority": c.priority },
        }),
      ),
    ],
  },
  {
    id: "notion",
    name: "Notion",
    category: "Documents",
    description: "Create pages your whole team can use.",
    color: "#201515",
    events: [
      action(
        "create_page",
        "Create Page",
        "Create page in Notion",
        7,
        [tokens("title", "Page title", "{{Name}}"), select("folder", "Put it in", ["Clients", "Projects", "Meeting notes"]), long("content", "Page content", "{{Name}}\n{{Email}}")],
        (c) => ({ line: `Page created in ${c.folder}`, sentence: `Created the page "${or(c.title, "Untitled")}" in ${c.folder}.`, output: { Page: c.title, "Page folder": c.folder } }),
      ),
    ],
  },
  {
    id: "googlesheets",
    name: "Google Sheets",
    category: "Documents",
    description: "Add a new row every time something happens.",
    color: "#34A853",
    events: [
      trigger(
        "new_row",
        "New Row",
        "New Row in Google Sheets",
        "row",
        select("sheet", "Spreadsheet", ["Lead tracker", "Orders", "Event guests"]),
        [sample("Name", "Elena Park"), sample("Company", "Parkside Bakery"), sample("Email", "elena@parkside.example")],
        (c) => [`New row for ${or(c.Name, "someone")}`, `${or(c.Name, "Someone")} was added to your ${c.sheet} spreadsheet.`],
      ),
      action(
        "add_row",
        "Add Row",
        "Add row in Google Sheets",
        2,
        [select("sheet", "Spreadsheet", ["Lead tracker", "Payments", "Orders"]), tokens("a", "First column", "{{Name}}"), tokens("b", "Second column", "{{Email}}"), tokens("c", "Third column", "{{Company}}")],
        (c) => ({ line: `Row added to ${c.sheet}`, sentence: `Added a row for ${or(c.a, "this record")} to ${c.sheet}.`, output: { Spreadsheet: c.sheet, Row: [c.a, c.b, c.c].filter(Boolean).join(", ") } }),
      ),
    ],
  },
  {
    id: "mailchimp",
    name: "Mailchimp",
    category: "Email",
    description: "Grow your mailing list on its own.",
    color: "#201515",
    events: [
      action(
        "add_subscriber",
        "Add Subscriber",
        "Add subscriber in Mailchimp",
        2,
        [select("audience", "Mailing list", ["Monthly newsletter", "Product news", "Customers"]), tokens("email", "Email", "{{Email}}"), tokens("name", "Name", "{{Name}}")],
        (c) => ({ line: `Added to ${c.audience}`, sentence: `Added ${or(c.name, or(c.email, "the subscriber"))} to ${c.audience}.`, output: { Subscriber: c.email, "Mailing list": c.audience } }),
      ),
    ],
  },
  {
    id: "trello",
    name: "Trello",
    category: "Projects",
    description: "Create cards so nothing gets forgotten.",
    color: "#0052CC",
    events: [
      action(
        "create_card",
        "Create Card",
        "Create card in Trello",
        2,
        [select("list", "List", ["To do", "This week", "Waiting"]), tokens("title", "Card title", "Follow up with {{Name}}"), long("details", "Details", "{{Message}}")],
        (c) => ({ line: `Card added to ${c.list}`, sentence: `Added the card "${or(c.title, "New card")}" to ${c.list}.`, output: { Card: c.title, "Card list": c.list } }),
      ),
    ],
  },
  {
    id: "airtable",
    name: "Airtable",
    category: "Documents",
    description: "Save records to your team's shared base.",
    color: "#18BFFF",
    events: [
      action(
        "create_record",
        "Create Record",
        "Create record in Airtable",
        2,
        [select("table", "Table", ["Clients", "Orders", "Requests"]), tokens("name", "Name", "{{Name}}"), long("notes", "Notes", "{{Email}}")],
        (c) => ({ line: `Record saved in ${c.table}`, sentence: `Saved ${or(c.name, "a new record")} in the ${c.table} table.`, output: { Record: c.name, Table: c.table } }),
      ),
    ],
  },
];

const byId = new Map(APPS.map((a) => [a.id, a]));
export const getApp = (id: string | null) => (id ? byId.get(id) : undefined);
export const getEvent = (app: string | null, event: string | null) => getApp(app)?.events.find((e) => e.id === event);
