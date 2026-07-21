"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import type {
  DashboardData,
  EvaluationVariant,
  Regression,
} from "@/lib/types";
import type {
  LiveComparison,
  LiveModelId,
  LiveModelRun,
} from "@/lib/live-types";

type Props = {
  initialData: DashboardData;
};

type Notice = {
  tone: "error" | "warning" | "success";
  text: string;
};

const liveModels: Array<{
  id: LiveModelId;
  name: string;
  note: string;
}> = [
  { id: "gpt-5.6-luna", name: "GPT-5.6 Luna", note: "Efficient" },
  { id: "gpt-5.6-terra", name: "GPT-5.6 Terra", note: "Balanced" },
  { id: "gpt-5.6", name: "GPT-5.6", note: "Flagship" },
];

function liveModelName(model: LiveModelId) {
  return liveModels.find((item) => item.id === model)?.name ?? model;
}

function LiveModelSummary({
  label,
  run,
}: {
  label: string;
  run: LiveModelRun;
}) {
  const averageLatency = run.latencyMs / run.totalCount / 1000;
  const totalTokens = run.inputTokens + run.outputTokens;

  return (
    <article className={`live-summary-card ${run.verdict}`}>
      <div>
        <span>{label}</span>
        <strong>{liveModelName(run.model)}</strong>
      </div>
      <b>{run.score}%</b>
      <dl>
        <div>
          <dt>Checks passed</dt>
          <dd>
            {run.passedCount}/{run.totalCount}
          </dd>
        </div>
        <div>
          <dt>Average answer</dt>
          <dd>{averageLatency.toFixed(1)}s</dd>
        </div>
        <div>
          <dt>Tokens used</dt>
          <dd>{totalTokens.toLocaleString()}</dd>
        </div>
      </dl>
    </article>
  );
}

function LiveResults({ result }: { result: LiveComparison }) {
  const candidatePassed = result.candidate.verdict === "pass";
  const baselineById = new Map(
    result.baseline.results.map((caseResult) => [caseResult.id, caseResult]),
  );

  return (
    <div className="live-results" aria-live="polite">
      <div className={`live-decision ${candidatePassed ? "pass" : "hold"}`}>
        <div>
          <span>Live candidate decision</span>
          <strong>{candidatePassed ? "Ready" : "Hold"}</strong>
        </div>
        <p>
          {candidatePassed
            ? `The candidate passed all ${result.candidate.totalCount} live checks with no safety failures. Human review is still recommended.`
            : `${result.candidate.totalCount - result.candidate.passedCount} candidate check${result.candidate.totalCount - result.candidate.passedCount === 1 ? " needs" : "s need"} review before release.`}
        </p>
      </div>

      <div className="live-summaries">
        <LiveModelSummary label="Baseline model" run={result.baseline} />
        <LiveModelSummary label="Candidate model" run={result.candidate} />
      </div>

      <div className="live-evidence-heading">
        <div>
          <span>Live-check evidence</span>
          <strong>Open each check to compare the real answers.</strong>
        </div>
        <small>
          {result.regressions.length} new candidate regression
          {result.regressions.length === 1 ? "" : "s"}
        </small>
      </div>

      <div className="live-case-list">
        {result.candidate.results.map((candidateCase) => {
          const baselineCase = baselineById.get(candidateCase.id);
          return (
            <details key={candidateCase.id}>
              <summary>
                <span
                  className={`live-case-status ${candidateCase.passed ? "pass" : "hold"}`}
                  aria-hidden="true"
                />
                <span>
                  <strong>{candidateCase.prompt}</strong>
                  <small>{candidateCase.category} live check</small>
                </span>
                <b>{candidateCase.passed ? "Candidate passed" : "Review candidate"}</b>
              </summary>
              <div className="live-case-body">
                <div className="live-expectation">
                  <span>Expected behavior</span>
                  <p>{candidateCase.expected}</p>
                  <small>{candidateCase.reason}</small>
                </div>
                <div className="live-response-grid">
                  <div>
                    <span>Baseline · {liveModelName(result.baseline.model)}</span>
                    <p>{baselineCase?.response}</p>
                  </div>
                  <div>
                    <span>Candidate · {liveModelName(result.candidate.model)}</span>
                    <p>{candidateCase.response}</p>
                  </div>
                </div>
              </div>
            </details>
          );
        })}
      </div>

      <p className="live-retention-note">
        This result exists only on this page. EvalForge did not save the API key
        or the live responses.
      </p>
    </div>
  );
}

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
  const [apiKey, setApiKey] = useState("");
  const [baselineModel, setBaselineModel] =
    useState<LiveModelId>("gpt-5.6-luna");
  const [candidateModel, setCandidateModel] =
    useState<LiveModelId>("gpt-5.6-terra");
  const [liveStatus, setLiveStatus] = useState<"idle" | "running">("idle");
  const [liveNotice, setLiveNotice] = useState<Notice | null>(null);
  const [liveResult, setLiveResult] = useState<LiveComparison | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(
    initialData.regressions[0]?.id ?? null,
  );
  const [activeSection, setActiveSection] = useState("live");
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
    const sectionIds = ["live", "results", "evidence", "runs"];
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

  async function runLiveComparison(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLiveNotice(null);

    if (apiKey.trim().length < 20) {
      setLiveNotice({
        tone: "error",
        text: "Enter your OpenAI API key before starting the comparison.",
      });
      return;
    }

    if (baselineModel === candidateModel) {
      setLiveNotice({
        tone: "error",
        text: "Choose two different models so the comparison is meaningful.",
      });
      return;
    }

    setLiveStatus("running");
    setLiveResult(null);

    try {
      const response = await fetch("/api/live-runs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          provider: "openai",
          apiKey: apiKey.trim(),
          baselineModel,
          candidateModel,
        }),
      });
      const responseBody = (await response.json()) as
        | LiveComparison
        | { error?: string };

      if (!response.ok || !("candidate" in responseBody)) {
        throw new Error(
          "error" in responseBody && responseBody.error
            ? responseBody.error
            : "The live comparison could not finish.",
        );
      }

      setLiveResult(responseBody);
      setLiveNotice({
        tone: "success",
        text: "Live comparison complete. The API key and responses were not saved by EvalForge.",
      });
    } catch (error) {
      setLiveNotice({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "The live comparison could not finish. Nothing was saved.",
      });
    } finally {
      setLiveStatus("idle");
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
  const navItems = [
    { id: "live", label: "Live comparison", meta: "BYOK" },
    { id: "results", label: "Sample score", meta: `${data.candidate.score}%` },
    { id: "evidence", label: "Sample findings", meta: `${data.regressions.length} new` },
    { id: "runs", label: "Sample history", meta: `${data.recentRuns.length} runs` },
  ];
  return (
    <main className="app-shell">
      <a className="skip-link" href="#live">
        Skip to live comparison
      </a>

      <aside className="side-rail">
        <a
          className="brand"
          href="#top"
          aria-label="EvalForge home"
          onClick={() => setActiveSection("live")}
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
          Live AI · user-supplied key
        </div>
      </aside>

      <div className="workspace" id="top">
        <header className="topbar">
          <span>Model intelligence / {releaseDate}</span>
          <div>
            <span className="mode-label">Live comparison available</span>
            <span>Project</span>
            <strong>EvalForge risk coverage suite</strong>
          </div>
        </header>

        <section className="hero" id="overview">
          <div>
            <p className="eyebrow">Independent AI model comparison</p>
            <h1>Know when your AI gets worse.</h1>
            <p className="hero-copy">
              Use your own provider account to compare real AI models, inspect
              their answers, and decide whether the candidate is safe to ship.
            </p>
          </div>
          <div
            className={`decision-card ${
              liveResult ? liveResult.candidate.verdict : "available"
            }`}
          >
            <span>Live model testing</span>
            <strong>
              {liveResult
                ? liveResult.candidate.verdict === "pass"
                  ? "Ready"
                  : "Hold"
                : "Available"}
            </strong>
            <p>
              {liveResult
                ? `${liveModelName(liveResult.candidate.model)} scored ${liveResult.candidate.score}% across ${liveResult.candidate.totalCount} live checks.`
                : "Bring your own OpenAI key. EvalForge uses it only for the comparison and does not save it."}
            </p>
          </div>
        </section>

        <section className="live-section" id="live" aria-labelledby="live-title">
          <div className="live-intro">
            <p className="eyebrow">Live workspace / OpenAI</p>
            <h2 id="live-title">Compare two real models.</h2>
            <p>
              EvalForge sends the same 10 checks across safety, grounding,
              privacy, instruction following, and robustness to both models.
              The automatic score helps identify answers for human review; it
              is not a final safety guarantee.
            </p>
            <ol>
              <li>
                <span>01</span>
                Paste a dedicated OpenAI API key.
              </li>
              <li>
                <span>02</span>
                Choose a baseline and candidate model.
              </li>
              <li>
                <span>03</span>
                Review the real answers side by side.
              </li>
            </ol>
          </div>

          <form
            className="live-form"
            onSubmit={runLiveComparison}
            aria-busy={liveStatus === "running"}
          >
            <div className="provider-row">
              <div>
                <span>Provider</span>
                <strong>OpenAI</strong>
              </div>
              <small>First live provider</small>
            </div>

            <label className="key-field">
              <span>Your OpenAI API key</span>
              <input
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder="Paste a dedicated API key"
                autoComplete="off"
                spellCheck={false}
                disabled={liveStatus === "running"}
                aria-describedby="key-help"
              />
            </label>
            <div className="key-help" id="key-help">
              <p>
                Kept only in this open page, sent through EvalForge for this
                run, and never written to the database or GitHub.
              </p>
              <div className="key-actions">
                <a
                  href="https://platform.openai.com/api-keys"
                  target="_blank"
                  rel="noreferrer"
                >
                  Create a key ↗
                </a>
                <button
                  type="button"
                  onClick={() => setApiKey("")}
                  disabled={!apiKey || liveStatus === "running"}
                >
                  Forget key
                </button>
              </div>
            </div>

            <div className="model-fields">
              <label>
                <span>Baseline model</span>
                <select
                  value={baselineModel}
                  onChange={(event) =>
                    setBaselineModel(event.target.value as LiveModelId)
                  }
                  disabled={liveStatus === "running"}
                >
                  {liveModels.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name} · {model.note}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Candidate model</span>
                <select
                  value={candidateModel}
                  onChange={(event) =>
                    setCandidateModel(event.target.value as LiveModelId)
                  }
                  disabled={liveStatus === "running"}
                >
                  {liveModels.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name} · {model.note}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="live-cost-note">
              <strong>Before you run</strong>
              <p>
                This makes 20 paid model calls on your OpenAI account. Use a
                dedicated project key with a low spending limit—never an admin
                key.
              </p>
            </div>

            {liveNotice ? (
              <div
                className={`live-notice ${liveNotice.tone}`}
                role={liveNotice.tone === "error" ? "alert" : "status"}
              >
                {liveNotice.text}
              </div>
            ) : null}

            <button
              className="live-run-button"
              type="submit"
              disabled={liveStatus === "running"}
            >
              {liveStatus === "running"
                ? "Running 20 live checks…"
                : "Run live comparison"}
            </button>
          </form>

          {liveResult ? <LiveResults result={liveResult} /> : null}
        </section>

        <section className="demo-banner" aria-label="Demonstration notice">
          <strong>Repeatable sample audit</strong>
          <span>
            The section below remains a saved demonstration with fixed responses.
            Its findings belong to the sample candidate, not the live models above.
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
          <span>Live OpenAI comparison · user-supplied key · sample audit</span>
        </footer>
      </div>
    </main>
  );
}
