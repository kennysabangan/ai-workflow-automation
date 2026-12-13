import { ClaudePlanner } from "@/lib/agent/claude-planner";
import { MockPlanner } from "@/lib/agent/mock-planner";
import { runAgent, type Resume } from "@/lib/agent/runtime";
import type { Lead } from "@/lib/leads";

// Webhook endpoint: POST a lead (e.g. from a website form, Typeform, Webflow or a CRM webhook)
// and the agent qualifies it and calls its tools. Body: { lead } or { lead, resume }.
// With ANTHROPIC_API_KEY set, Claude plans the tool calls; otherwise the deterministic mock does.
export async function POST(req: Request) {
  let body: { lead?: Lead; resume?: Resume };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Body must be JSON" }, { status: 400 });
  }
  const lead = body.lead;
  if (!lead?.name || !lead?.email) return Response.json({ error: "lead.name and lead.email are required" }, { status: 400 });

  // A paused run must resume with the same planner that started it.
  const resumeMode = body.resume ? (body.resume.state.planner as { messages?: unknown }).messages ? "live" : "mock" : null;
  const useLive = !!process.env.ANTHROPIC_API_KEY && resumeMode !== "mock";

  if (useLive) {
    try {
      return Response.json(await runAgent(lead, new ClaudePlanner(lead, body.resume?.state.planner), body.resume));
    } catch (e) {
      console.error("Live agent failed, falling back to mock planner:", e);
      if (body.resume) return Response.json({ error: "Live model unavailable; please start a new run." }, { status: 502 });
    }
  }

  const run = await runAgent(lead, new MockPlanner(lead, body.resume?.state.planner), body.resume);
  if (useLive) run.events.unshift({ type: "notice", ms: 0, text: "Live model unavailable; this run used the mock planner." });
  return Response.json(run);
}
