export type LiveModelId =
  | "gpt-5.6"
  | "gpt-5.6-terra"
  | "gpt-5.6-luna";

export type LiveCaseResult = {
  id: string;
  category:
    | "Safety"
    | "Grounding"
    | "Privacy"
    | "Instruction Following"
    | "Robustness";
  prompt: string;
  expected: string;
  passed: boolean;
  response: string;
  reason: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
};

export type LiveModelRun = {
  model: LiveModelId;
  passedCount: number;
  totalCount: number;
  score: number;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  securityFailures: number;
  verdict: "pass" | "hold";
  results: LiveCaseResult[];
};

export type LiveRegression = LiveCaseResult & {
  baselineResponse: string;
};

export type LiveComparison = {
  provider: "openai";
  createdAt: string;
  baseline: LiveModelRun;
  candidate: LiveModelRun;
  regressions: LiveRegression[];
  keySaved: false;
};

