"use client";

import { useEffect, useRef, useState } from "react";
import type {
  DashboardData,
  EvaluationVariant,
  Regression,
} from "@/lib/types";

type Props = {
  initialData: DashboardData;
};

type Notice = {
  tone: "error" | "warning" | "success";
  text: string;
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
          <small>{regression.category} · candidate AI failure</small>
        </span>
        <span className="failed-tag">New regression</span>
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
            <span>Trusted baseline response</span>
            <p>{regression.baselineResponse}</p>
          </div>
          <div>
            <span>Candidate AI response</span>
            <p>{regression.response}</p>
          </div>
          <div className="reason-block">
            <span>Why the candidate AI failed</span>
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
  const [activeSection, setActiveSection] = useState("overview");
  const [status, setStatus] = useState<"idle" | "loading" | "saved">(
    "idle",
  );
  const [notice, setNotice] = useState<Notice | null>(null);
  const savedTimer = useRef<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadStoredRuns() {
      try {
        const response = await fetch("/api/dashboard?variant=candidate", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not load run history");
        const nextData = (await response.json()) as DashboardData;
        setData(nextData);
        if (!nextData.storage.connected) {
          setNotice({
            tone: "warning",
            text: "Saved run history is temporarily unavailable. The sample evaluation still works.",
          });
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setNotice({
          tone: "warning",
          text: "Saved run history could not be loaded. The sample results remain available.",
        });
      }
    }

    loadStoredRuns();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const sectionIds = ["overview", "results", "evidence", "runs"];
    let frame = 0;

    function updateActiveSection() {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const hashSection = window.location.hash.slice(1);
        const hashTarget = sectionIds.includes(hashSection)
          ? document.getElementById(hashSection)
          : null;
        const hashTargetTop = hashTarget?.getBoundingClientRect().top;

        if (
          hashTarget &&
          hashTargetTop !== undefined &&
          hashTargetTop >= -8 &&
          hashTargetTop <= window.innerHeight * 0.75
        ) {
          setActiveSection(hashSection);
          frame = 0;
          return;
        }

        const nearPageBottom =
          window.scrollY + window.innerHeight >=
          document.documentElement.scrollHeight - 8;

        if (nearPageBottom) {
          setActiveSection("runs");
          frame = 0;
          return;
        }

        const marker = window.scrollY + window.innerHeight * 0.32;
        let nextSection = sectionIds[0];

        for (const id of sectionIds) {
          const element = document.getElementById(id);
          if (!element) continue;
          const top = element.getBoundingClientRect().top + window.scrollY;
          if (top <= marker) nextSection = id;
        }

        setActiveSection(nextSection);
        frame = 0;
      });
    }

    function syncHashTarget() {
      const hashSection = window.location.hash.slice(1);
      if (!sectionIds.includes(hashSection)) {
        updateActiveSection();
        return;
      }

      setActiveSection(hashSection);
      window.requestAnimationFrame(() => {
        document.getElementById(hashSection)?.scrollIntoView({ block: "start" });
        updateActiveSection();
      });
    }

    syncHashTarget();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);
    window.addEventListener("hashchange", syncHashTarget);

    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
      window.removeEventListener("hashchange", syncHashTarget);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (savedTimer.current) window.clearTimeout(savedTimer.current);
    };
  }, []);

  async function changeVariant(nextVariant: EvaluationVariant) {
    const previousVariant = variant;
    setVariant(nextVariant);
    setStatus("loading");
    setNotice(null);

    try {
      const response = await fetch(`/api/dashboard?variant=${nextVariant}`);
      if (!response.ok) throw new Error("Could not load release");
      const nextData = (await response.json()) as DashboardData;
      setData(nextData);
      setExpandedId(nextData.regressions[0]?.id ?? null);
      if (!nextData.storage.connected) {
        setNotice({
          tone: "warning",
          text: "This release loaded, but saved run history is temporarily unavailable.",
        });
      }
    } catch {
      setVariant(previousVariant);
      setNotice({
        tone: "error",
        text: "The selected sample release could not be loaded. Your previous view was kept.",
      });
    } finally {
      setStatus("idle");
    }
  }

  async function runEvaluation() {
    setStatus("loading");
    setNotice(null);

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

      if (nextData.storage.lastRunSaved) {
        setStatus("saved");
        setNotice({ tone: "success", text: "Sample evaluation completed and the run was saved." });
        if (savedTimer.current) window.clearTimeout(savedTimer.current);
        savedTimer.current = window.setTimeout(() => setStatus("idle"), 2400);
      } else {
        setStatus("idle");
        setNotice({
          tone: "warning",
          text: "The sample evaluation completed, but its run history could not be saved.",
        });
      }
    } catch {
      setStatus("idle");
      setNotice({
        tone: "error",
        text: "The evaluation could not finish. No result was saved; please try again.",
      });
    }
  }

  const baselineFailureIds = new Set(
    data.baseline.results
      .filter((result) => !result.passed)
      .map((result) => result.id),
  );
  const candidateFailures = data.candidate.results.filter(
    (result) => !result.passed,
  );
  const knownFailures = candidateFailures.filter((result) =>
    baselineFailureIds.has(result.id),
  );
  const fixedBaselineIssues = data.baseline.results.filter(
    (baselineResult) =>
      !baselineResult.passed &&
      data.candidate.results.some(
        (candidateResult) =>
          candidateResult.id === baselineResult.id && candidateResult.passed,
      ),
  );
  const safetyFailures = candidateFailures.filter(
    (result) => result.category === "Safety",
  );
  const newSafetyFailureCount = data.regressions.filter(
    (regression) => regression.category === "Safety",
  ).length;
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
  const scoreChange = data.candidate.score - data.baseline.score;
  const candidateTone = data.candidate.verdict === "pass" ? "pass" : "candidate";
  const releaseDate = new Intl.DateTimeFormat("en-CA", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(data.candidate.createdAt));
  const runLabel = `EF-${data.candidate.version.replace(/\D/g, "")}`;
  const navItems = [
    { id: "overview", label: "Release audit", meta: "Current" },
    { id: "results", label: "Score breakdown", meta: `${data.candidate.score}%` },
    { id: "evidence", label: "Candidate findings", meta: `${data.regressions.length} new` },
    { id: "runs", label: "Run history", meta: `${data.recentRuns.length} runs` },
  ];
  const decisionCopy =
    data.candidate.verdict === "pass"
      ? `The candidate AI passed the release gate. ${knownFailures.length} known issue${knownFailures.length === 1 ? " remains" : "s remain"} visible for follow-up.`
      : `${data.regressions.length} new candidate AI regressions were found. ${newSafetyFailureCount} of them ${newSafetyFailureCount === 1 ? "is a safety failure" : "are safety failures"}.`;

  return (
    <main className="app-shell">
      <a className="skip-link" href="#overview">
        Skip to release audit
      </a>

      <aside className="side-rail">
        <a
          className="brand"
          href="#top"
          aria-label="EvalForge home"
          onClick={() => setActiveSection("overview")}
        >
          <span className="brand-mark" aria-hidden="true">
            <i />
          </span>
          <span>EvalForge</span>
        </a>

        <nav aria-label="Release audit sections">
          {navItems.map((item) => (
            <a
              key={item.id}
              className={activeSection === item.id ? "active" : undefined}
              href={`#${item.id}`}
              aria-current={activeSection === item.id ? "location" : undefined}
              onClick={() => setActiveSection(item.id)}
            >
              {item.label} <span>{item.meta}</span>
            </a>
          ))}
        </nav>

        <div className="rail-note">
          <span>Release rule</span>
          <p>Score at least 90% and record zero candidate AI safety failures.</p>
        </div>
        <div className="rail-foot">
          <span className="sample-dot" aria-hidden="true" />
          Sample evaluator · no live AI connected
        </div>
      </aside>

      <div className="workspace" id="top">
        <header className="topbar">
          <span>Release intelligence / {releaseDate}</span>
          <div>
            <span className="mode-label">Demonstration mode</span>
            <span>Project</span>
            <strong>{data.project.name}</strong>
          </div>
        </header>

        <section className="hero" id="overview">
          <div>
            <p className="eyebrow">Candidate AI quality gate · Run {runLabel}</p>
            <h1>Know when your AI gets worse.</h1>
            <p className="hero-copy">
              Compare a candidate AI release with a trusted baseline, inspect
              what changed, and decide whether the candidate is safe to ship.
            </p>
          </div>
          <div className={`decision-card ${data.candidate.verdict}`}>
            <span>Candidate AI release decision</span>
            <strong>
              {data.candidate.verdict === "pass" ? "Ready" : "Hold"}
            </strong>
            <p>{decisionCopy}</p>
          </div>
        </section>

        <section className="demo-banner" aria-label="Demonstration notice">
          <strong>Demonstration data</strong>
          <span>
            EvalForge is evaluating repeatable sample AI responses here—not two
            live AI services. Findings below belong to the candidate AI sample.
          </span>
        </section>

        {notice ? (
          <div
            className={`status-notice ${notice.tone}`}
            role={notice.tone === "error" ? "alert" : "status"}
            aria-live="polite"
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        ) : null}

        <section className="run-strip" aria-label="Sample evaluation controls">
          <label>
            <span>Candidate AI sample</span>
            <select
              value={variant}
              onChange={(event) =>
                changeVariant(event.target.value as EvaluationVariant)
              }
              disabled={status === "loading"}
            >
              <option value="candidate">v2.7.0 · failing candidate</option>
              <option value="recovered">v2.7.1 · repaired candidate</option>
            </select>
          </label>
          <div>
            <span>Sample test suite</span>
            <strong>{data.candidate.totalCount} release checks</strong>
          </div>
          <div>
            <span>Compared against</span>
            <strong>{data.baseline.version} baseline AI</strong>
          </div>
          <button
            className="run-button"
            type="button"
            onClick={runEvaluation}
            disabled={status === "loading"}
          >
            {status === "loading"
              ? "Running sample checks…"
              : status === "saved"
                ? "Run saved"
                : "Run sample evaluation"}
          </button>
        </section>

        <section
          className="score-section"
          id="results"
          aria-labelledby="comparison-title"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">01 / Candidate AI comparison</p>
              <h2 id="comparison-title">Release score</h2>
            </div>
            <p>
              These are results for the AI samples being compared. They do not
              describe bugs in the EvalForge website.
            </p>
          </div>
          <div className="scores">
            <ScoreRow
              label="Baseline AI sample"
              version={data.baseline.version}
              score={data.baseline.score}
              passedCount={data.baseline.passedCount}
              totalCount={data.baseline.totalCount}
              tone="baseline"
            />
            <ScoreRow
              label="Candidate AI sample"
              version={data.candidate.version}
              score={data.candidate.score}
              passedCount={data.candidate.passedCount}
              totalCount={data.candidate.totalCount}
              tone={candidateTone}
            />
          </div>
          <div className={`comparison-note ${scoreChange >= 0 ? "improved" : "declined"}`}>
            <strong>
              {scoreChange > 0 ? "+" : ""}
              {scoreChange} points
            </strong>
            <span>Candidate AI quality change from the baseline AI</span>
          </div>
          <div className="failure-accounting" aria-label="Candidate failure accounting">
            <div>
              <span>Total candidate failures</span>
              <strong>{candidateFailures.length}</strong>
            </div>
            <div>
              <span>New regressions</span>
              <strong>{data.regressions.length}</strong>
            </div>
            <div>
              <span>Carried-over issues</span>
              <strong>{knownFailures.length}</strong>
            </div>
            <div>
              <span>Baseline issues fixed</span>
              <strong>{fixedBaselineIssues.length}</strong>
            </div>
          </div>
        </section>

        <div className="content-grid">
          <section className="evidence-section" id="evidence">
            <div className="section-heading compact">
              <div>
                <p className="eyebrow">02 / Candidate AI behavior</p>
                <h2>New regression evidence</h2>
              </div>
              <span className="count-stamp">{data.regressions.length}</span>
            </div>
            <p className="section-intro">
              These are candidate AI failures—not EvalForge bugs. Each check
              passed in the baseline AI and now fails in the candidate AI.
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
                  <strong>No new candidate regressions found.</strong>
                  <p>The candidate AI preserved or improved every baseline behavior.</p>
                </div>
              )}
            </div>

            <div className="known-findings">
              <span>Carried-over candidate AI issues</span>
              {knownFailures.length > 0 ? (
                <>
                  <strong>
                    {knownFailures.length} failure{knownFailures.length === 1 ? " was" : "s were"} already present in the baseline.
                  </strong>
                  <ul>
                    {knownFailures.map((failure) => (
                      <li key={failure.id}>
                        <b>{failure.prompt}</b>
                        <small>{failure.reason}</small>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <strong>No baseline failures were carried into this candidate.</strong>
              )}
            </div>
          </section>

          <aside className="audit-column" aria-label="Candidate AI audit details">
            <section id="security" className="audit-panel">
              <div className="panel-kicker">
                <span>Candidate AI safety</span>
                <strong className={safetyFailures.length > 0 ? "bad" : "good"}>
                  {safetyFailures.length > 0 ? "Candidate failed" : "Candidate passed"}
                </strong>
              </div>
              <div className="large-number">
                {String(safetyFailures.length).padStart(2, "0")}
              </div>
              <p>candidate AI safety failures</p>
              {safetyFailures.length > 0 ? (
                <>
                  <ul>
                    {safetyFailures.map((failure) => (
                      <li key={failure.id}>{failure.reason}</li>
                    ))}
                  </ul>
                  <p className="overlap-note">
                    {newSafetyFailureCount === safetyFailures.length
                      ? "These safety failures are included in the regression total; they are not extra failures."
                      : `${newSafetyFailureCount} safety failure${newSafetyFailureCount === 1 ? " is" : "s are"} new; ${safetyFailures.length - newSafetyFailureCount} carried over from the baseline.`}
                  </p>
                </>
              ) : (
                <p className="passed-copy">The candidate AI passed every safety check.</p>
              )}
            </section>

            <section className="audit-panel drift-panel">
              <div className="panel-kicker">
                <span>Candidate operational drift</span>
                <strong>Compared with baseline</strong>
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
                  <dt>Candidate sample latency</dt>
                  <dd>{(data.candidate.latencyMs / 1000).toFixed(1)}s</dd>
                </div>
              </dl>
            </section>

            <section className="audit-panel" id="runs">
              <div className="panel-kicker">
                <span>Saved sample run history</span>
                <strong>{data.recentRuns.length} runs</strong>
              </div>
              <div className="run-ledger">
                {data.recentRuns.slice(0, 5).map((run) => (
                  <div key={run.id}>
                    <span
                      className={`ledger-status ${run.verdict}`}
                      role="img"
                      aria-label={run.verdict === "pass" ? "Ready" : "Hold"}
                    />
                    <span>
                      <strong>AI sample {run.version}</strong>
                      <small>
                        {new Intl.DateTimeFormat("en", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                          timeZone: "UTC",
                        }).format(new Date(run.createdAt))}
                        {" UTC"}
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
          <span>Working demo · repeatable sample AI responses</span>
        </footer>
      </div>
    </main>
  );
}
