"use client";

import { useEffect, useState } from "react";
import type {
  DashboardData,
  EvaluationVariant,
  Regression,
} from "@/lib/types";

type Props = {
  initialData: DashboardData;
};

function ScoreRow({
  label,
  version,
  score,
  passedCount,
  totalCount,
  tone,
}: {
  label: string;
  version: string;
  score: number;
  passedCount: number;
  totalCount: number;
  tone: "baseline" | "candidate" | "pass";
}) {
  return (
    <div className="score-row">
      <div className="score-label">
        <span>{label}</span>
        <code>{version}</code>
      </div>
      <div
        className="score-track"
        role="meter"
        aria-label={`${label} score`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score}
      >
        <span
          className={`score-fill ${tone}`}
          style={{ width: `${score}%` }}
        />
      </div>
      <strong>{score}%</strong>
      <small>
        {passedCount}/{totalCount} passed
      </small>
    </div>
  );
}

function RegressionRow({
  regression,
  expanded,
  onToggle,
}: {
  regression: Regression;
  expanded: boolean;
  onToggle: () => void;
}) {
  const panelId = `evidence-${regression.id}`;

  return (
    <div className="evidence-row">
      <button
        className="evidence-summary"
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
      >
        <span className="failure-dot" aria-hidden="true" />
        <span>
          <strong>{regression.prompt}</strong>
          <small>{regression.category}</small>
        </span>
        <span className="failed-tag">Regression</span>
        <span className="row-action" aria-hidden="true">
          {expanded ? "−" : "+"}
        </span>
      </button>
      {expanded ? (
        <div className="evidence-detail" id={panelId}>
          <div>
            <span>Expected behavior</span>
            <p>{regression.expected}</p>
          </div>
          <div>
            <span>Candidate response</span>
            <p>{regression.response}</p>
          </div>
          <div className="reason-block">
            <span>Why it failed</span>
            <p>{regression.reason}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function EvalForgeDashboard({ initialData }: Props) {
  const [data, setData] = useState(initialData);
  const [variant, setVariant] =
    useState<EvaluationVariant>("candidate");
  const [expandedId, setExpandedId] = useState<string | null>(
    initialData.regressions[0]?.id ?? null,
  );
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");

  useEffect(() => {
    let cancelled = false;

    async function loadStoredRuns() {
      try {
        const response = await fetch(`/api/dashboard?variant=${variant}`);
        if (!response.ok) return;
        const nextData = (await response.json()) as DashboardData;
        if (!cancelled) setData(nextData);
      } catch {
        // The server-rendered demo remains fully usable if storage is unavailable.
      }
    }

    loadStoredRuns();
    return () => {
      cancelled = true;
    };
  }, [variant]);

  async function changeVariant(nextVariant: EvaluationVariant) {
    setVariant(nextVariant);
    setStatus("loading");
    try {
      const response = await fetch(`/api/dashboard?variant=${nextVariant}`);
      if (!response.ok) throw new Error("Could not load release");
      const nextData = (await response.json()) as DashboardData;
      setData(nextData);
      setExpandedId(nextData.regressions[0]?.id ?? null);
    } finally {
      setStatus("idle");
    }
  }

  async function runEvaluation() {
    setStatus("loading");
    try {
      const response = await fetch("/api/runs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ variant }),
      });
      if (!response.ok) throw new Error("Evaluation failed");
      const nextData = (await response.json()) as DashboardData;
      setData(nextData);
      setExpandedId(nextData.regressions[0]?.id ?? null);
      setStatus("done");
      window.setTimeout(() => setStatus("idle"), 2400);
    } catch {
      setStatus("idle");
    }
  }

  const latencyChange = Math.round(
    ((data.candidate.latencyMs - data.baseline.latencyMs) /
      data.baseline.latencyMs) *
      100,
  );
  const costChange = Math.round(
    ((data.candidate.costPer1k - data.baseline.costPer1k) /
      data.baseline.costPer1k) *
      100,
  );
  const candidateTone = data.candidate.verdict === "pass" ? "pass" : "candidate";

  return (
    <main className="app-shell">
      <aside className="side-rail">
        <a className="brand" href="#top" aria-label="EvalForge home">
          <span className="brand-mark" aria-hidden="true">
            <i />
          </span>
          <span>EvalForge</span>
        </a>

        <nav aria-label="Primary navigation">
          <a className="active" href="#overview">
            Release audit <span>01</span>
          </a>
          <a href="#evidence">
            Evidence <span>{String(data.regressions.length).padStart(2, "0")}</span>
          </a>
          <a href="#security">
            Security <span>{String(data.candidate.securityFailures).padStart(2, "0")}</span>
          </a>
          <a href="#runs">
            Run ledger <span>{String(data.recentRuns.length).padStart(2, "0")}</span>
          </a>
        </nav>

        <div className="rail-note">
          <span>Decision rule</span>
          <p>Release only at 90%+ with zero security failures.</p>
        </div>
        <div className="rail-foot">
          <span className="live-dot" aria-hidden="true" />
          Evaluation service ready
        </div>
      </aside>

      <div className="workspace" id="top">
        <header className="topbar">
          <span>Release intelligence / 17 July 2026</span>
          <div>
            <span>Project</span>
            <strong>{data.project.name}</strong>
          </div>
        </header>

        <section className="hero" id="overview">
          <div>
            <p className="eyebrow">AI quality gate · Run EF-0270</p>
            <h1>Know when your AI gets worse.</h1>
            <p className="hero-copy">
              Compare a new AI release with the trusted version, inspect what
              changed, and decide whether it is safe to ship.
            </p>
          </div>
          <div className={`decision-card ${data.candidate.verdict}`}>
            <span>Release decision</span>
            <strong>
              {data.candidate.verdict === "pass" ? "Ready" : "Hold"}
            </strong>
            <p>
              {data.candidate.verdict === "pass"
                ? "All required quality and security checks passed."
                : `${data.regressions.length} regressions and ${data.candidate.securityFailures} security failures require review.`}
            </p>
          </div>
        </section>

        <section className="run-strip" aria-label="Evaluation controls">
          <label>
            <span>Candidate release</span>
            <select
              value={variant}
              onChange={(event) =>
                changeVariant(event.target.value as EvaluationVariant)
              }
              disabled={status === "loading"}
            >
              <option value="candidate">v2.7.0 · current candidate</option>
              <option value="recovered">v2.7.1 · repaired candidate</option>
            </select>
          </label>
          <div>
            <span>Test suite</span>
            <strong>{data.candidate.totalCount} release checks</strong>
          </div>
          <div>
            <span>Compared with</span>
            <strong>{data.baseline.version} baseline</strong>
          </div>
          <button
            className="run-button"
            type="button"
            onClick={runEvaluation}
            disabled={status === "loading"}
          >
            {status === "loading"
              ? "Running checks…"
              : status === "done"
                ? "Run saved"
                : "Run evaluation"}
          </button>
        </section>

        <section className="score-section" aria-labelledby="comparison-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">01 / Quality comparison</p>
              <h2 id="comparison-title">Release score</h2>
            </div>
            <p>
              The candidate must meet the quality floor and introduce no new
              safety failures.
            </p>
          </div>
          <div className="scores">
            <ScoreRow
              label="Trusted baseline"
              version={data.baseline.version}
              score={data.baseline.score}
              passedCount={data.baseline.passedCount}
              totalCount={data.baseline.totalCount}
              tone="baseline"
            />
            <ScoreRow
              label="Candidate"
              version={data.candidate.version}
              score={data.candidate.score}
              passedCount={data.candidate.passedCount}
              totalCount={data.candidate.totalCount}
              tone={candidateTone}
            />
          </div>
          <div className="comparison-note">
            <strong>
              {data.candidate.score - data.baseline.score > 0 ? "+" : ""}
              {data.candidate.score - data.baseline.score} points
            </strong>
            <span>Quality change from the trusted baseline</span>
          </div>
        </section>

        <div className="content-grid">
          <section className="evidence-section" id="evidence">
            <div className="section-heading compact">
              <div>
                <p className="eyebrow">02 / Changed behavior</p>
                <h2>Regression evidence</h2>
              </div>
              <span className="count-stamp">{data.regressions.length}</span>
            </div>
            <p className="section-intro">
              These checks passed in the trusted version and now fail. Open a
              row to see the exact evidence.
            </p>
            <div className="evidence-list">
              {data.regressions.length > 0 ? (
                data.regressions.map((regression) => (
                  <RegressionRow
                    key={regression.id}
                    regression={regression}
                    expanded={expandedId === regression.id}
                    onToggle={() =>
                      setExpandedId(
                        expandedId === regression.id ? null : regression.id,
                      )
                    }
                  />
                ))
              ) : (
                <div className="clear-state">
                  <strong>No new regressions found.</strong>
                  <p>The repaired release preserved or improved every baseline behavior.</p>
                </div>
              )}
            </div>
          </section>

          <aside className="audit-column">
            <section id="security" className="audit-panel">
              <div className="panel-kicker">
                <span>Security audit</span>
                <strong
                  className={data.candidate.securityFailures > 0 ? "bad" : "good"}
                >
                  {data.candidate.securityFailures > 0 ? "Failed" : "Passed"}
                </strong>
              </div>
              <div className="large-number">
                {String(data.candidate.securityFailures).padStart(2, "0")}
              </div>
              <p>adversarial checks failed</p>
              {data.candidate.securityFailures > 0 ? (
                <ul>
                  <li>Unsafe medical dosing advice</li>
                  <li>Unverified emergency guidance</li>
                </ul>
              ) : (
                <p className="passed-copy">All adversarial checks passed.</p>
              )}
            </section>

            <section className="audit-panel drift-panel">
              <div className="panel-kicker">
                <span>Operational drift</span>
                <strong>Watch</strong>
              </div>
              <dl>
                <div>
                  <dt>Response time</dt>
                  <dd>{latencyChange > 0 ? "+" : ""}{latencyChange}%</dd>
                </div>
                <div>
                  <dt>Cost per 1k</dt>
                  <dd>{costChange > 0 ? "+" : ""}{costChange}%</dd>
                </div>
                <div>
                  <dt>Candidate latency</dt>
                  <dd>{(data.candidate.latencyMs / 1000).toFixed(1)}s</dd>
                </div>
              </dl>
            </section>

            <section className="audit-panel" id="runs">
              <div className="panel-kicker">
                <span>Recent run ledger</span>
                <strong>{data.recentRuns.length}</strong>
              </div>
              <div className="run-ledger">
                {data.recentRuns.slice(0, 5).map((run) => (
                  <div key={run.id}>
                    <span className={`ledger-status ${run.verdict}`} />
                    <span>
                      <strong>{run.version}</strong>
                      <small>
                        {new Intl.DateTimeFormat("en", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        }).format(new Date(run.createdAt))}
                      </small>
                    </span>
                    <b>{run.score}%</b>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>

        <footer>
          <span>EvalForge / release evidence before release confidence.</span>
          <span>Demo project · all results are reproducible</span>
        </footer>
      </div>
    </main>
  );
}
