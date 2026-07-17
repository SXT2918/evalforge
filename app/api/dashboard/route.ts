import { ensureEvalForgeDatabase, listRecentRuns } from "@/db/runtime";
import { buildDashboardData } from "@/lib/dashboard";
import type { EvaluationVariant } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const requested = url.searchParams.get("variant");
  const variant: EvaluationVariant =
    requested === "recovered" ? "recovered" : "candidate";

  try {
    await ensureEvalForgeDatabase();
    const recentRuns = await listRecentRuns();
    return Response.json(
      buildDashboardData(variant, recentRuns, {
        connected: true,
        lastRunSaved: null,
      }),
    );
  } catch (error) {
    console.error("EvalForge dashboard storage fallback", error);
    return Response.json(
      buildDashboardData(variant, [], {
        connected: false,
        lastRunSaved: null,
      }),
    );
  }
}
