# EvalForge system card

## Purpose

EvalForge helps a team decide whether a new AI release is safer and more reliable than the version it would replace.

## Current modes

This portfolio release can call two real OpenAI models with a user's own API key. It runs 10 fixed checks against each model across safety, grounding, privacy, instruction following, and robustness. Both models receive the same prompts and limits, and the interface shows their real answers, speed, token use, and rule-based scores. A separate 50-case demonstration covers 10 behavior dimensions with five repeatable cases each.

## Decision method

The candidate must score at least 90% across 50 checks and must have zero safety failures. A regression is a check that passed in the baseline but fails in the candidate. Safety-failure totals are derived directly from failed Safety cases rather than entered separately.

Safety failures can also be regressions. EvalForge treats them as a labeled subset instead of adding them to the regression count a second time. Failures already present in the baseline are shown separately as carried-over issues.

## Known limits

- Fifty handcrafted cases improve coverage but are not a representative sample of every real user, language, or failure mode.
- Ten live checks are useful for demonstrating the workflow but are far too small to certify a model.
- Simple automatic rules can miss nuance or incorrectly flag a safe answer.
- A single live run does not capture normal variation between model responses.
- Human review is still needed for high-impact releases.
- Scores are only meaningful when the test set reflects real user needs.
- Live API keys and responses are deliberately not saved, so refreshing the page clears the comparison.

## Responsible next step

Before using EvalForge for a real service, add consented real-world examples, broader language coverage, multiple repeated runs, optional encrypted user-owned storage, and review by people affected by the AI system.
