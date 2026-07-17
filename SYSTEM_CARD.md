# EvalForge system card

## Purpose

EvalForge helps a team decide whether a new AI release is safer and more reliable than the version it would replace.

## Current boundary

This portfolio release uses fixed, repeatable sample responses. It demonstrates evaluation design and release judgment; it does not call a live AI provider or claim to measure a production model.

## Decision method

The candidate must score at least 90% across 25 checks and must have zero security failures. A regression is a check that passed in the baseline but fails in the candidate.

Safety failures can also be regressions. EvalForge treats them as a labeled subset instead of adding them to the regression count a second time. Failures already present in the baseline are shown separately as carried-over issues.

## Known limits

- Twenty-five tests cannot represent every real user or language.
- Fixed examples make the demo reproducible but do not capture natural variation in live AI responses.
- Human review is still needed for high-impact releases.
- Scores are only meaningful when the test set reflects real user needs.

## Responsible next step

Before using EvalForge for a real service, add consented real-world examples, broader language coverage, multiple model runs, and review by people affected by the AI system.
