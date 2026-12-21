import { list, num, obj, requireFields, round2, shortId, str, StepError, usd } from "./engine";
import type { Workflow } from "./types";

type Line = { description: string; qty: number; unit_price: number; amount: number; account: string };
type Parsed = { vendor: string; invoice_number: string; issue_date: string; due_date: string; line_items: Line[]; subtotal: number; tax: number; total: number };
type Checks = { passed: boolean; checks: { rule: string; ok: boolean; detail: string }[] };

const AUTO_APPROVE_LIMIT = 500;
const APPROVED_VENDORS = ["harbor office supply", "atlas fleet repair"];

const accountFor = (d: string) =>
  /repair|brake|fleet|tire|labor/i.test(d) ? "6220 Vehicle maintenance" : /paper|toner|desk|chair|supply/i.test(d) ? "6100 Office supplies" : "6900 Uncategorized";
const field = (lines: string[], label: RegExp) => lines.find((l) => label.test(l))?.replace(label, "").trim() ?? "";

const message = (subject: string, from: string, file: string, pdf_text: string[]) => ({ from, subject, attachment: { filename: file, pages: 1, pdf_text } });

export const invoiceWorkflow: Workflow = {
  id: "invoice-to-accounting",
  name: "Invoice PDF extraction to accounting sync",
  short: "Invoice processing",
  route: "Email → QuickBooks / Xero",
  description: "Read the PDF attached to an email, extract each line item, check the math and the vendor, then draft the bill and hold it for approval.",
  roi: { runsPerMonth: 220, maxRuns: 1000, manualMinutes: 11, hourlyCost: 34, errorBefore: 4, errorAfter: 0.5, residualMinutes: 1.5 },
  samples: [
    {
      id: "approval",
      label: "Needs approval",
      payload: message("Invoice AF-20418", "billing@atlasfleet.example", "AF-20418.pdf", [
        "Vendor: Atlas Fleet Repair",
        "Invoice: AF-20418",
        "Issued: 2027-01-04",
        "Due: 2027-02-03",
        "Brake pad set, front | 4 | 86.50 | 346.00",
        "Labor, brake service | 6 | 115.00 | 690.00",
        "Tax: 85.47",
        "Total: 1121.47",
      ]),
    },
    {
      id: "auto",
      label: "Auto-approved",
      payload: message("Invoice HO-7731", "ar@harboroffice.example", "HO-7731.pdf", [
        "Vendor: Harbor Office Supply",
        "Invoice: HO-7731",
        "Issued: 2027-01-06",
        "Due: 2027-02-05",
        "Copy paper, case | 5 | 41.90 | 209.50",
        "Black toner | 2 | 64.00 | 128.00",
        "Tax: 27.84",
        "Total: 365.34",
      ]),
    },
    {
      id: "mismatch",
      label: "Total is wrong",
      payload: message("Invoice AF-20420", "billing@atlasfleet.example", "AF-20420.pdf", [
        "Vendor: Atlas Fleet Repair",
        "Invoice: AF-20420",
        "Issued: 2027-01-08",
        "Due: 2027-02-07",
        "Tire rotation | 3 | 45.00 | 135.00",
        "Tax: 11.14",
        "Total: 246.14",
      ]),
    },
  ],
  steps: [
    {
      id: "email",
      name: "Email with invoice",
      app: "Gmail / Outlook",
      kind: "trigger",
      icon: "email",
      description: "Watches the accounts-payable inbox for messages with a PDF.",
      latency: [110, 90],
      run: ({ payload }) => {
        requireFields(payload, ["from"]);
        const file = obj(payload.attachment);
        const lines = list(file.pdf_text).map((l) => str(l)).filter(Boolean);
        if (!lines.length) throw new StepError("No readable PDF text at attachment.pdf_text");
        return {
          input: payload,
          output: { message_id: `msg_${shortId(JSON.stringify(payload))}`, from: str(payload.from), filename: str(file.filename, "attachment.pdf"), text_lines: lines.length },
          summary: str(file.filename, "attachment.pdf"),
          log: [`New message from ${str(payload.from)}`, `Extracted ${lines.length} text lines from ${str(file.filename, "attachment.pdf")}`],
        };
      },
    },
    {
      id: "parse",
      name: "AI line-item parser",
      app: "LLM, structured output",
      kind: "ai",
      icon: "sparkle",
      description: "Turns invoice text into typed fields and suggests a ledger account per line.",
      latency: [820, 320],
      promptOverhead: 780,
      run: ({ payload }) => {
        const lines = list(obj(payload.attachment).pdf_text).map((l) => str(l)).filter(Boolean);
        const line_items: Line[] = lines
          .map((l) => l.split("|").map((c) => c.trim()))
          .filter((c) => c.length === 4)
          .map(([description, qty, price, amount]) => ({ description, qty: num(qty), unit_price: num(price), amount: num(amount), account: accountFor(description) }));
        if (!line_items.length) throw new StepError("No line items found. Expected: description | qty | unit price | amount");
        const output: Parsed = {
          vendor: field(lines, /^vendor:/i),
          invoice_number: field(lines, /^invoice:/i),
          issue_date: field(lines, /^issued:/i),
          due_date: field(lines, /^due:/i),
          line_items,
          subtotal: round2(line_items.reduce((s, l) => s + l.amount, 0)),
          tax: num(field(lines, /^tax:/i)),
          total: num(field(lines, /^total:/i)),
        };
        return {
          input: { schema: "invoice.v2", document: lines },
          output,
          summary: `${line_items.length} line ${line_items.length === 1 ? "item" : "items"}, ${usd(output.total)}`,
          log: [`Parsed ${line_items.length} line items from ${output.vendor || "unknown vendor"}`, "Response matched JSON Schema invoice.v2"],
        };
      },
    },
    {
      id: "validate",
      name: "Validation rules",
      app: "TypeScript rules",
      kind: "logic",
      icon: "rules",
      description: "Plain code, not AI: re-adds the math, checks dates and the vendor list.",
      latency: [12, 16],
      run: ({ outputs }) => {
        const inv = outputs.parse as Parsed;
        const expected = round2(inv.subtotal + inv.tax);
        const badLine = inv.line_items.find((l) => Math.abs(round2(l.qty * l.unit_price) - l.amount) > 0.01);
        const [issued, due] = [Date.parse(inv.issue_date), Date.parse(inv.due_date)];
        const checks = [
          { rule: "line_math", ok: !badLine, detail: badLine ? `${badLine.description}: ${badLine.qty} × ${badLine.unit_price} is not ${badLine.amount}` : "qty × price matches every line" },
          { rule: "total_matches", ok: Math.abs(expected - inv.total) <= 0.01, detail: `lines + tax = ${usd(expected)}, invoice says ${usd(inv.total)}` },
          { rule: "dates_valid", ok: due >= issued, detail: `issued ${inv.issue_date || "missing"}, due ${inv.due_date || "missing"}` },
          { rule: "known_vendor", ok: APPROVED_VENDORS.includes(inv.vendor.toLowerCase()), detail: inv.vendor || "vendor missing" },
        ];
        const failed = checks.filter((c) => !c.ok);
        const output: Checks = { passed: !failed.length, checks };
        return {
          input: { vendor: inv.vendor, subtotal: inv.subtotal, tax: inv.tax, total: inv.total, line_items: inv.line_items.length },
          output,
          summary: failed.length ? `${failed.length} of ${checks.length} checks flagged` : `${checks.length} of ${checks.length} checks passed`,
          log: failed.length ? failed.map((c) => `Flagged ${c.rule}: ${c.detail}`) : ["All checks passed"],
        };
      },
    },
    {
      id: "draft",
      name: "Create draft bill",
      app: "QuickBooks / Xero",
      kind: "action",
      icon: "file",
      description: "Writes a draft only. Nothing is payable until the next step clears it.",
      latency: [430, 220],
      run: ({ outputs }) => {
        const inv = outputs.parse as Parsed;
        const { passed } = outputs.validate as Checks;
        return {
          input: {
            vendor: inv.vendor,
            doc_number: inv.invoice_number,
            due_date: inv.due_date,
            lines: inv.line_items.map((l) => ({ account: l.account, description: l.description, amount: l.amount })),
            tax: inv.tax,
          },
          output: { bill_id: `bill_${shortId(inv.vendor + inv.invoice_number, 6)}`, status: "draft", amount: inv.total, flagged: !passed },
          summary: `Draft for ${usd(inv.total)}`,
          log: [`Draft bill ${inv.invoice_number || "(no number)"} saved`, passed ? "PDF attached to draft" : "PDF attached, draft marked as flagged"],
        };
      },
    },
    {
      id: "approval",
      name: "Approval",
      app: "Slack or email",
      kind: "human",
      icon: "user",
      description: `Clean bills under ${usd(AUTO_APPROVE_LIMIT)} pass. Everything else waits for a person.`,
      latency: [90, 60],
      run: ({ outputs, decision }) => {
        const inv = outputs.parse as Parsed;
        const { passed, checks } = outputs.validate as Checks;
        const reasons = [
          ...(inv.total > AUTO_APPROVE_LIMIT ? [`${usd(inv.total)} is over the ${usd(AUTO_APPROVE_LIMIT)} auto-approve limit`] : []),
          ...checks.filter((c) => !c.ok).map((c) => c.detail),
        ];
        const auto = passed && !reasons.length;
        const input = { bill: inv.invoice_number, amount: inv.total, auto_approve_limit: AUTO_APPROVE_LIMIT, reasons };
        if (!auto && !decision)
          return {
            status: "waiting",
            input,
            output: { status: "waiting_for_approval", reasons },
            summary: "Waiting for a person",
            log: [`Paused: ${reasons.join("; ")}`],
            preview: { channel: "Approval request", title: `${inv.vendor || "Unknown vendor"}, ${usd(inv.total)}`, body: reasons.join("\n") },
          };
        const approved = auto || decision === "approve";
        return {
          input,
          output: { status: approved ? "approved" : "rejected", by: auto ? "rule:auto_approve" : "you (demo reviewer)", bill_status: approved ? "open" : "void" },
          summary: auto ? "Auto-approved by rule" : approved ? "Approved, bill is open" : "Rejected, draft voided",
          log: [approved ? `Bill moved from draft to open, due ${inv.due_date || "date missing"}` : "Draft voided and vendor thread flagged"],
        };
      },
    },
  ],
};
