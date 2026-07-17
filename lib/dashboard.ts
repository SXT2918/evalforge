import { evaluateVariant, findRegressions } from "./evaluator";
import type {
  DashboardData,
  EvaluationVariant,
  RunSummary,
} from "./types";

export function buildDashboardData(
  variant: EvaluationVariant = "candidate",
  storedRuns: RunSummary[] = [],
  storage: DashboardData["storage"] = {
    connected: false,
    lastRunSaved: null,
  },
): DashboardData {
  const baseline = evaluateVariant("baseline");
  const candidate = evaluateVariant(variant);
  const fallbackRuns: RunSummary[] = [
    evaluateVariant("recovered"),
    evaluateVariant("candidate"),
    evaluateVariant("baseline"),
  ].map((run) => ({
    id: run.id,
    variant: run.variant,
    version: run.version,
    createdAt: run.createdAt,
    passedCount: run.passedCount,
    totalCount: run.totalCount,
    score: run.score,
    latencyMs: run.latencyMs,
    costPer1k: run.costPer1k,
    securityFailures: run.securityFailures,
    verdict: run.verdict,
  }));

  return {
    project: {
      name: "CivicGuide Assistant",
      description:
        "Release checks for a public-service assistant before it reaches residents.",
    },
    baseline,
    candidate,
    regressions: findRegressions(baseline, candidate),
    recentRuns: storedRuns.length > 0 ? storedRuns : fallbackRuns,
    storage,
  };
}
