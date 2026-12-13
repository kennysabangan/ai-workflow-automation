// Deterministic stand-in for the LLM, used when no API key is configured.
// It makes the same kind of tool calls a real model would, in the same order.
import { BUDGET_VALUE, BUSINESS, CONFIDENCE_THRESHOLD, firstName, inServiceArea, scoreLead, type Lead, type Qualification } from "../leads";
import type { Planner, PlannerTurn, ToolCall, ToolResult } from "./runtime";
import type { BookingResult, CrmInput, EmailInput, SlackInput } from "./tools";

type Phase = "score" | "route" | "notify" | "after_review" | "finish" | "done";
type State = { phase: Phase; q: Qualification | null; booking: BookingResult | null; decision: "approve" | "reject" | null };

const MODEL = "mock-planner (no API key)";

export class MockPlanner implements Planner {
  readonly mode = "mock" as const;
  private s: State;
  private n = 0;

  constructor(private lead: Lead, snapshot?: unknown) {
    this.s = (snapshot as State) ?? { phase: "score", q: null, booking: null, decision: null };
  }

  snapshot() {
    return this.s;
  }

  private call(name: string, input: object): ToolCall {
    return { id: `call_${this.s.phase}_${++this.n}`, name, input: input as Record<string, unknown> };
  }

  async next(results: ToolResult[]): Promise<PlannerTurn> {
    for (const r of results) {
      if (r.name === "book_calendar_slot" && !r.isError) this.s.booking = r.output as BookingResult;
      if (r.name === "request_human_review") this.s.decision = (r.output as { decision: "approve" | "reject" }).decision;
    }
    const lead = this.lead;
    const turn = (text: string, calls: ToolCall[], ms: number): PlannerTurn => ({ model: MODEL, text, calls, ms });

    switch (this.s.phase) {
      case "score": {
        const q = scoreLead(lead);
        this.s.q = q;
        this.s.phase = "route";
        return turn("Reading the form submission and scoring the lead against budget, timeline, fit and location.", [this.call("record_qualification", q)], 1350);
      }

      case "route": {
        const q = this.s.q!;
        if (q.confidence < CONFIDENCE_THRESHOLD) {
          this.s.phase = "after_review";
          return turn(
            `Confidence is ${q.confidence.toFixed(2)}, below the ${CONFIDENCE_THRESHOLD} threshold. Logging the lead and asking a person before contacting them.`,
            [
              this.call("update_crm_record", this.crm("Needs review", "Priya Shah", "Paused for human review: mixed signals.")),
              this.call("request_human_review", {
                reason: `Budget ${lead.budget} but timeline "${lead.timeline}" and a short, vague message. Score ${q.score}, confidence ${q.confidence.toFixed(2)}.`,
                suggested_action: "Offer a free 30-minute design consult and hold a slot this week.",
              }),
            ],
            980,
          );
        }
        this.s.phase = "notify";
        if (q.tier === "Nurture") {
          return turn(
            "Low-value or out-of-area request with high confidence. Logging as nurture; no estimator time needed.",
            [this.call("update_crm_record", this.crm("Nurture", "Automated", q.summary))],
            820,
          );
        }
        const hot = q.tier === "Hot";
        return turn(
          hot
            ? "Hot lead. Assigning the senior estimator and holding the earliest on-site walkthrough."
            : "Warm lead. Assigning the project coordinator and holding a design consult.",
          [
            this.call("update_crm_record", this.crm(hot ? "Estimate requested" : "Qualified", hot ? "Marcus Lee" : "Priya Shah", q.summary)),
            this.call("book_calendar_slot", {
              email: lead.email,
              event_type: hot ? "onsite-walkthrough-60" : "design-consult-30",
              earliest: hot ? "today" : "this_week",
            }),
          ],
          1120,
        );
      }

      case "after_review": {
        if (this.s.decision === "approve") {
          this.s.phase = "notify";
          return turn(
            "Approved by the reviewer. Holding a design consult slot.",
            [
              this.call("update_crm_record", this.crm("Qualified", "Priya Shah", "Approved by reviewer. Consult offered.")),
              this.call("book_calendar_slot", { email: lead.email, event_type: "design-consult-30", earliest: "this_week" }),
            ],
            760,
          );
        }
        this.s.phase = "finish";
        return turn(
          "Reviewer declined. Moving to nurture and sending a friendly, no-pressure reply.",
          [
            this.call("update_crm_record", this.crm("Nurture", "Automated", "Declined by reviewer. Nurture sequence.")),
            this.call("send_followup_email", this.email("nurture")),
          ],
          840,
        );
      }

      case "notify": {
        this.s.phase = "finish";
        const q = this.s.q!;
        const kind = this.s.decision === "approve" ? "consult" : q.tier === "Hot" ? "hot" : q.tier === "Warm" ? "consult" : "nurture";
        return turn(
          this.s.booking
            ? `Slot held for ${this.s.booking.slot_label}. Writing a personal follow-up with the confirmation link and alerting the owner.`
            : "Writing a helpful reply and posting a low-priority note for the team.",
          [this.call("send_followup_email", this.email(kind)), this.call("post_slack_alert", this.slack())],
          1480,
        );
      }

      case "finish":
      default: {
        this.s.phase = "done";
        const q = this.s.q!;
        return turn(`Done. ${lead.company || lead.name} is ${q.tier.toLowerCase()} (${q.score}/100) and every follow-up step is complete.`, [], 420);
      }
    }
  }

  private crm(stage: CrmInput["stage"], owner: CrmInput["owner"], note: string): CrmInput {
    const l = this.lead;
    return { email: l.email, name: l.name, company: l.company || null, stage, owner, score: this.s.q!.score, deal_value: BUDGET_VALUE[l.budget], note };
  }

  private email(kind: "hot" | "consult" | "nurture"): EmailInput {
    const l = this.lead;
    const fn = firstName(l.name);
    const link = this.s.booking?.confirm_url ?? `${BUSINESS.bookingBase}/quick-call`;
    const slot = this.s.booking?.slot_label;
    const service = l.service.toLowerCase();
    if (kind === "hot") {
      return {
        to: l.email,
        subject: `${l.company || fn}: next steps on your ${service}`,
        body: [
          `Hi ${fn},`,
          `Thanks for the detailed request. A ${service}${l.company ? ` for ${l.company}` : ""} is exactly the kind of project our licensed crew handles every week, permits included.`,
          `I've held ${slot} for an on-site walkthrough with Marcus, our senior estimator. Confirm with one click (or pick another time):`,
          link,
          `You'll have a written, itemized quote within 48 hours of the visit.`,
          `Talk soon,\nThe ${BUSINESS.name} team`,
        ].join("\n\n"),
        send_mode: "send_now",
      };
    }
    if (kind === "consult") {
      return {
        to: l.email,
        subject: `Ideas for your ${service}, ${fn}`,
        body: [
          `Hi ${fn},`,
          `Thanks for reaching out about your ${service}. No pressure on timing: a lot of our clients start with a free 30-minute consult to get a realistic budget range before deciding anything.`,
          `I've held ${slot} for you with Priya, our project coordinator. Confirm or choose another time here:`,
          link,
          `Best,\nPriya Shah, ${BUSINESS.name}`,
        ].join("\n\n"),
        send_mode: "send_now",
      };
    }
    return {
      to: l.email,
      subject: `Thanks for reaching out, ${fn}`,
      body: [
        `Hi ${fn},`,
        l.service === "Outlet / small repair"
          ? "Thanks for getting in touch. Simple jobs like this typically run $180–$350 depending on wiring access."
          : `Thanks for getting in touch about your ${service}. Whenever you're ready, we're happy to share ideas and a realistic budget range.`,
        inServiceArea(l.zip)
          ? `If you'd like an exact price, you can book a quick call here: ${link}`
          : `Your ZIP (${l.zip}) is just outside our service area, so we'd recommend a local licensed electrician. If that changes, you can reach us here: ${link}`,
        `Cheers,\nThe ${BUSINESS.name} team`,
      ].join("\n\n"),
      send_mode: "send_now",
    };
  }

  private slack(): SlackInput {
    const l = this.lead;
    const q = this.s.q!;
    const who = l.company || l.name;
    if (this.s.decision === "approve") {
      return { channel: "#new-leads", text: `Approved after review: ${who} · ${l.service}. Consult held for ${this.s.booking?.slot_label}.`, mention: "@priya" };
    }
    if (q.tier === "Hot") {
      return {
        channel: "#hot-leads",
        text: `🔥 Hot lead ${q.score}/100: ${who} · ${l.service} · ${l.budget}. Walkthrough held for ${this.s.booking?.slot_label}.`,
        mention: "@marcus",
      };
    }
    if (q.tier === "Warm") {
      return { channel: "#new-leads", text: `Warm lead ${q.score}/100: ${who} · ${l.service}. Consult held for ${this.s.booking?.slot_label}.`, mention: "@priya" };
    }
    return { channel: "#nurture-feed", text: `Nurture ${q.score}/100: ${who} · ${l.service}. Auto-replied, no action needed.`, mention: null };
  }
}
