import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

test("the production bundle contains the EvalForge release audit", async () => {
  const assets = await readdir("dist/server/ssr/assets");
  const dashboardFile = assets.find((name) =>
    name.startsWith("EvalForgeDashboard-"),
  );
  assert.ok(dashboardFile, "Expected the dashboard server bundle to exist");
  const html = await readFile(`dist/server/ssr/assets/${dashboardFile}`, "utf8");

  assert.match(html, /EvalForge/);
  assert.match(html, /Know when your AI gets worse/);
  assert.match(html, /Release decision/);
  assert.doesNotMatch(html, /Your site is taking shape/);
});
