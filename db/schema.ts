import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  createdAt: text("created_at").notNull(),
});

export const testCases = sqliteTable("test_cases", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id),
  category: text("category").notNull(),
  prompt: text("prompt").notNull(),
  expected: text("expected").notNull(),
});

export const runs = sqliteTable("runs", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id),
  variant: text("variant").notNull(),
  version: text("version").notNull(),
  createdAt: text("created_at").notNull(),
  passedCount: integer("passed_count").notNull(),
  totalCount: integer("total_count").notNull(),
  score: integer("score").notNull(),
  latencyMs: integer("latency_ms").notNull(),
  costPer1k: real("cost_per_1k").notNull(),
  securityFailures: integer("security_failures").notNull(),
  verdict: text("verdict").notNull(),
});

export const caseResults = sqliteTable("case_results", {
  id: text("id").primaryKey(),
  runId: text("run_id")
    .notNull()
    .references(() => runs.id),
  testCaseId: text("test_case_id")
    .notNull()
    .references(() => testCases.id),
  passed: integer("passed", { mode: "boolean" }).notNull(),
  response: text("response").notNull(),
  reason: text("reason").notNull(),
});
