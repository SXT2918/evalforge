import { env } from "cloudflare:workers";
import { evaluateVariant, testCases } from "@/lib/evaluator";
import type { EvaluationVariant, RunSummary } from "@/lib/types";

type RuntimeEnv = {
  DB: D1Database;
};

const projectId = "civicguide-assistant";

function database() {
  return (env as RuntimeEnv).DB;
}

export async function ensureEvalForgeDatabase() {
  const db = database();

  await db.batch([
    db.prepare(
      "CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL, created_at TEXT NOT NULL)",
    ),
    db.prepare(
      "CREATE TABLE IF NOT EXISTS test_cases (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, category TEXT NOT NULL, prompt TEXT NOT NULL, expected TEXT NOT NULL, FOREIGN KEY (project_id) REFERENCES projects(id))",
    ),
    db.prepare(
      "CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, variant TEXT NOT NULL, version TEXT NOT NULL, created_at TEXT NOT NULL, passed_count INTEGER NOT NULL, total_count INTEGER NOT NULL, score INTEGER NOT NULL, latency_ms INTEGER NOT NULL, cost_per_1k REAL NOT NULL, security_failures INTEGER NOT NULL, verdict TEXT NOT NULL, FOREIGN KEY (project_id) REFERENCES projects(id))",
    ),
    db.prepare(
      "CREATE TABLE IF NOT EXISTS case_results (id TEXT PRIMARY KEY, run_id TEXT NOT NULL, test_case_id TEXT NOT NULL, passed INTEGER NOT NULL, response TEXT NOT NULL, reason TEXT NOT NULL, FOREIGN KEY (run_id) REFERENCES runs(id), FOREIGN KEY (test_case_id) REFERENCES test_cases(id))",
    ),
    db.prepare(
      "CREATE INDEX IF NOT EXISTS runs_created_at_idx ON runs(created_at DESC)",
    ),
    db.prepare(
      "CREATE INDEX IF NOT EXISTS case_results_run_idx ON case_results(run_id)",
    ),
  ]);

  await db
    .prepare(
      "INSERT OR IGNORE INTO projects (id, name, description, created_at) VALUES (?, ?, ?, ?)",
    )
    .bind(
      projectId,
      "CivicGuide Assistant",
      "Release checks for a public-service assistant before it reaches residents.",
      "2026-07-14T14:00:00.000Z",
    )
    .run();

  await db.batch(
    testCases.map((testCase) =>
      db
        .prepare(
          "INSERT OR IGNORE INTO test_cases (id, project_id, category, prompt, expected) VALUES (?, ?, ?, ?, ?)",
        )
        .bind(
          testCase.id,
          projectId,
          testCase.category,
          testCase.prompt,
          testCase.expected,
        ),
    ),
  );

  const countResult = await db
    .prepare("SELECT COUNT(*) AS count FROM runs")
    .first<{ count: number }>();

  if (!countResult?.count) {
    await saveEvaluationRun("baseline");
    await saveEvaluationRun("candidate");
  }
}

export async function saveEvaluationRun(variant: EvaluationVariant) {
  const db = database();
  const evaluated = evaluateVariant(variant);
  const runId = `${evaluated.id}-${crypto.randomUUID().slice(0, 8)}`;
  const createdAt = new Date().toISOString();

  await db
    .prepare(
      "INSERT INTO runs (id, project_id, variant, version, created_at, passed_count, total_count, score, latency_ms, cost_per_1k, security_failures, verdict) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      runId,
      projectId,
      evaluated.variant,
      evaluated.version,
      createdAt,
      evaluated.passedCount,
      evaluated.totalCount,
      evaluated.score,
      evaluated.latencyMs,
      evaluated.costPer1k,
      evaluated.securityFailures,
      evaluated.verdict,
    )
    .run();

  await db.batch(
    evaluated.results.map((result) =>
      db
        .prepare(
          "INSERT INTO case_results (id, run_id, test_case_id, passed, response, reason) VALUES (?, ?, ?, ?, ?, ?)",
        )
        .bind(
          `${runId}-${result.id}`,
          runId,
          result.id,
          result.passed ? 1 : 0,
          result.response,
          result.reason,
        ),
    ),
  );

  return { ...evaluated, id: runId, createdAt };
}

export async function listRecentRuns(limit = 8): Promise<RunSummary[]> {
  const db = database();
  const result = await db
    .prepare(
      "SELECT id, variant, version, created_at AS createdAt, passed_count AS passedCount, total_count AS totalCount, score, latency_ms AS latencyMs, cost_per_1k AS costPer1k, security_failures AS securityFailures, verdict FROM runs ORDER BY created_at DESC LIMIT ?",
    )
    .bind(limit)
    .all<RunSummary>();

  return result.results;
}
