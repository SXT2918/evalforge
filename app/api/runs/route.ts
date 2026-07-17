import {
  ensureEvalForgeDatabase,
  listRecentRuns,
  saveEvaluationRun,
} from "@/db/runtime";
import { buildDashboardData } from "@/lib/dashboard";
import type { EvaluationVariant } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { variant?: string };

  try {
    body = (await request.json()) as { variant?: string };
  } catch {
    return Response.json(
      { error: "The request body must be valid JSON." },
      { status: 400 },
    );
  }

  const variant: EvaluationVariant =
    body.variant === "recovered" ? "recovered" : "candidate";

  try {
    await ensureEvalForgeDatabase();
    await saveEvaluationRun(variant);
    const recentRuns = await listRecentRuns();
    return Response.json(
      buildDashboardData(variant, recentRuns, {
        connected: true,
        lastRunSaved: true,
      }),
      { status: 201 },
    );
  } catch (error) {
    console.error("EvalForge run storage fallback", error);
    return Response.json(
      buildDashboardData(variant, [], {
        connected: false,
        lastRunSaved: false,
      }),
      { status: 200 },
    );
  }
}
