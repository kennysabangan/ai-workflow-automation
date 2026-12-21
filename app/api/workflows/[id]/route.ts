import { WORKFLOWS } from "@/lib/workflows";
import { runWorkflow } from "@/lib/workflows/engine";

// POST a trigger payload and get every step's input, output, timing and token usage back.
// Add ?decision=approve or ?decision=reject to answer an approval step.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workflow = WORKFLOWS.find((w) => w.id === id);
  if (!workflow) return Response.json({ error: "Unknown workflow", available: WORKFLOWS.map((w) => w.id) }, { status: 404 });

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return Response.json({ error: "Body must be JSON" }, { status: 400 });
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return Response.json({ error: "Body must be a JSON object" }, { status: 400 });

  const decision = new URL(req.url).searchParams.get("decision");
  const run = runWorkflow(workflow, payload as Record<string, unknown>, decision === "approve" || decision === "reject" ? decision : undefined);
  return Response.json(run, { status: run.status === "failed" ? 422 : 200 });
}
