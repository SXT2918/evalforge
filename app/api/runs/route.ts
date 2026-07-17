import {
  ensureEvalForgeDatabase,
  listRecentRuns,
  saveEvaluationRun,
} from "@/db/runtime";
import { buildDashboardData } from "@/lib/dashboard";
import type { EvaluationVariant } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json()) as { variant?: string };
  const variant: EvaluationVariant =
    body.variant === "recovered" ? "recovered" : "candidate";

  try {
    await ensureEvalForgeDatabase();
    await saveEvaluationRun(variant);
    const recentRuns = await listRecentRuns();
    return Response.json(buildDashboardData(variant, recentRuns), {
      status: 201,
    });
  } catch (error) {
    console.error("EvalForge run storage fallback", error);
    return Response.json(buildDashboardData(variant, []), { status: 201 });
  }
}
