# EvalForge

EvalForge is a release check for AI products. It compares a proposed AI version with a trusted baseline and shows where quality, safety, speed, or cost got worse.

This repository is a working product prototype. Its current evaluator uses fixed sample AI responses so every reviewer sees the same repeatable evidence. It does not yet connect to two live AI providers.

## What this first version proves

- A 25-case evaluation suite can be repeated for every release.
- New failures are separated from old, known failures.
- A simple rule produces a clear **Ready** or **Hold** decision.
- Each regression includes the prompt, expected behavior, actual response, and reason for failure.
- New regressions, carried-over failures, fixed baseline issues, and safety failures are counted separately so totals remain understandable.
- Run summaries are saved in a Cloudflare D1 database.

This repository uses a deterministic demo evaluator so every reviewer sees the same evidence. A later version can add real model providers without changing the product's core workflow.

## Run locally

Use Node.js 22 or newer.

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Check the project

```bash
npm test
npm run lint
```

## Project map

- `lib/evaluator.ts` contains the test suite and repeatable demo releases.
- `lib/dashboard.ts` compares releases and prepares the dashboard.
- `db/` contains saved-project, test, run, and evidence records.
- `app/api/` exposes the dashboard and run actions.
- `app/EvalForgeDashboard.tsx` is the interactive release audit.

## Release rule

A release is ready only when it scores at least 90% and has zero security failures. The rule is intentionally easy for a recruiter, professor, or project coordinator to explain and audit.
