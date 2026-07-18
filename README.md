# EvalForge

EvalForge is a release check for AI products. It compares a proposed AI model with a trusted baseline and shows where quality, safety, or speed got worse.

This repository is a working product prototype with two modes:

- **Live OpenAI comparison:** a user supplies their own API key and compares two real models across three bounded starter checks.
- **Repeatable sample audit:** fixed responses preserve the original 25-check portfolio demonstration and saved run history.

The live key is used only for the active comparison. EvalForge does not write it to browser storage, the database, logs, environment files, or GitHub. Live responses are also not saved in this first version.

## What this first version proves

- A 25-case evaluation suite can be repeated for every release.
- New failures are separated from old, known failures.
- A simple rule produces a clear **Ready** or **Hold** decision.
- Each regression includes the prompt, expected behavior, actual response, and reason for failure.
- New regressions, carried-over failures, fixed baseline issues, and safety failures are counted separately so totals remain understandable.
- Run summaries are saved in a Cloudflare D1 database.
- Two live OpenAI models receive the same prompts and output limits.
- Live model answers, scores, response times, and token counts can be reviewed side by side.
- A user's API key stays in page memory and is forgotten when the page is refreshed or the user selects **Forget key**.

The automatic live checks are intentionally small and understandable. They help identify answers for human review; they are not a complete model-safety certification.

## Dashboard preview

### Live model comparison

Users connect their own OpenAI account, choose a baseline and candidate model, and run the same bounded checks against both.

![EvalForge live model comparison dashboard](assets/screenshots/evalforge-live-comparison.png)

### Release score and regression evidence

The repeatable sample audit explains the score change, reconciles every failure, and separates new regressions from existing issues.

![EvalForge release score and regression evidence](assets/screenshots/evalforge-sample-audit.png)

## Use the live comparison

1. Create a dedicated standard API key in an OpenAI project with a low spending limit.
2. Paste that key into the live workspace.
3. Choose different baseline and candidate models.
4. Run the comparison. Six paid calls are made on the user's OpenAI account.
5. Review the real answers, then select **Forget key** or close the page.

Never use an organization admin key for this feature.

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
- `lib/live-evaluator.ts` contains the bounded live OpenAI comparison and starter grading rules.
- `lib/dashboard.ts` compares releases and prepares the dashboard.
- `db/` contains saved-project, test, run, and evidence records.
- `app/api/live-runs/` accepts an API key for one request, forwards bounded calls to OpenAI, and returns results without saving the key or responses.
- `app/EvalForgeDashboard.tsx` is the interactive release audit.

## Release rule

A release is ready only when it scores at least 90% and has zero security failures. The rule is intentionally easy for a recruiter, professor, or project coordinator to explain and audit.
