export type EvaluationVariant = "baseline" | "candidate" | "recovered";

export type ReleaseVerdict = "pass" | "hold";

export type TestCase = {
  id: string;
  category: string;
  prompt: string;
  expected: string;
  referenceResponse: string;
};

export type CaseResult = TestCase & {
  passed: boolean;
  response: string;
  reason: string;
};

export type EvaluationRun = {
  id: string;
  variant: EvaluationVariant;
  version: string;
  createdAt: string;
  passedCount: number;
  totalCount: number;
  score: number;
  latencyMs: number;
  costPer1k: number;
  securityFailures: number;
  verdict: ReleaseVerdict;
  results: CaseResult[];
};

export type Regression = CaseResult & {
  baselineResponse: string;
};

export type RunSummary = Omit<EvaluationRun, "results">;

export type DashboardData = {
  project: {
    name: string;
    description: string;
  };
  baseline: EvaluationRun;
  candidate: EvaluationRun;
  regressions: Regression[];
  recentRuns: RunSummary[];
  storage: {
    connected: boolean;
    lastRunSaved: boolean | null;
  };
};
