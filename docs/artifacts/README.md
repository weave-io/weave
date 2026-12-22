# docs/artifacts — Non-Normative Artifact Archive

This directory holds non-normative historical artifacts: proof outputs, terminal captures, diff summaries, and audit evidence produced during spec implementation.

**These files are not maintained as the system evolves.** They are audit history, not reference documentation.

See [Documentation Policy](../documentation-policy.md) for the full classification rules and retention policy.

---

## Index

- [`opencode2-feasibility/`](opencode2-feasibility/README.md) — go/no-go feasibility evidence for the opencode2 adapter (Spec 33), tasks A1–A6.
- [`cli-evals-migration-handoff.md`](cli-evals-migration-handoff.md) — working note for migrating `cli/evals` to scenario tests: method, the area's observable promises, and cautions.
- [`session-audit-2026-09.md`](session-audit-2026-09.md) — audit of 790 real OpenCode sessions (4–18 Sep 2026): baseline scorecard, decisions, and the WS0–WS4 remediation roadmap that Spec 37 starts.
- [`judge-bakeoff-2026-09-23.md`](judge-bakeoff-2026-09-23.md) — Spec 37 task 16.3: acceptance check for TypeSafe Jev as the eval judge against pass/fail labels on 20 real outputs and 10 constructed negatives, with Sonnet 5 as a reference. Outcome: Jev rejected (26/30 agreement, 8/12 fails caught); on the 24 Sep 2026 re-run (task 16.4a), with the missed checks stated in the rubrics, Jev accepted (28/30, 10/12).
- [`eval-baseline-2026-09-24.md`](eval-baseline-2026-09-24.md) — Spec 37 tasks 7.2–7.4: the pre-WS1 eval baseline on `main` (`d4d1bf17`, judge Jev): dev subset with three repeats and per-case flip rates, dev trajectory cases, and the full default matrix once, with time, cost, noise bands and suspected scoring defects. Local only; nothing published.
- [`eval-default-models-2026-09-25.md`](eval-default-models-2026-09-25.md) — the evals behind the builtin default models (Opus 5.5, Sonnet 5, Haiku 4.5, GPT 6 Sol and Luna), each candidate against Sonnet 4.5 on its agent's suite, three repeats, judge Jev. Local only.
- [`eval-copilot-default-models-2026-09-29.md`](eval-copilot-default-models-2026-09-29.md) — the evals and live Copilot check behind the GitHub Copilot defaults: Sonnet 5.5 against Sonnet 5 on Shuttle, GPT 6 Sol against Luna on Spindle, and the models an OpenCode 2 host signed in to Copilot registers. Local only.
- [`eval-default-models-2026-10-12.md`](eval-default-models-2026-10-12.md) — the evals behind the Claude-first defaults (#314): Opus 5.5 against GPT 6 Sol on Weft and Warp, Sonnet 5.5 against Luna on Spindle before and after a prompt fix, Haiku 5.5 against Haiku 4.5 on the new Thread suite, and Shuttle re-scored on its shipped prompt; five repeats with `eval compare-models`. Local only.
- [`eval-default-models-2026-12-22.md`](eval-default-models-2026-12-22.md) — the evals behind Opus 5.6 and Sonnet 5.6 as builtin defaults (#329): each 5.6 model against the 5.5 model it replaces on all seven suites, five repeats with `eval compare-models`. Weft, Pattern, Shuttle and Spindle clear the comparison steps of the bar; Loom fails on a scorer defect (#331); Tapestry and Warp were cut short by OpenRouter 402s. Local only.
- [`model-recommendations-spike.md`](model-recommendations-spike.md) — Spec 39 spike (1 Oct 2026): Ed25519 verification in Bun, the recommendations config layer, and a live model change on OpenCode 2.0.16 without a restart; found that a skipped recommendations layer reverts agents to their builtin models, and proposed atomic promotion as the mitigation.
- [`eval-readiness-model-recommendations.md`](eval-readiness-model-recommendations.md) — Spec 39 (1 Oct 2026): the agent evals measured against the model-recommendation publication bar, agent by agent, with the smallest regression each suite can detect, and the gaps (G1–G13) to close before a list that changes a model can ship.
- [`model-recommendations-live-proof-2026-10-01.md`](model-recommendations-live-proof-2026-10-01.md) — Spec 39 item 8 (1 Oct 2026): the released `0.3.0-next.0` adapter and CLI on a live OpenCode 2.0.16 host: the live tryweave.io list, a new list reaching Loom without a restart, the `models.changed` event and TUI toast, a tampered list rejected, and a corrupt `applied.json` skipped and recovered; found that the `status` RPC fails while `model_updates_unavailable` is reported (#303).

---

## What belongs here

- Terminal captures and command output from spec proof runs
- Diff outputs used as proof that a spec was implemented
- One-time validation reports and audit checklists that are not tied to a specific spec directory
- Any proof artifact from a new spec that does not have a dedicated `<N>-proofs/` subdirectory

## What does not belong here

- Durable guides (`docs/*.md`)
- Formal specs (`docs/specs/<N>-spec-*/`)
- ADRs (`docs/adr/`)
- Any file that must be kept current as the system changes

---

## Security

Artifacts in this directory must not contain:

- API keys, tokens, passwords, or secrets
- Real user home paths or private filesystem layouts
- Private prompt content or harness session transcripts
- Internal-only runtime outputs with sensitive data

Replace sensitive values with `[REDACTED]` before committing.
