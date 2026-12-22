# Eval record: Opus 5.6 and Sonnet 5.6 builtin defaults (22 Dec 2026)

> Non-normative artifact. The builtin defaults it supports are in
> [`packages/config/src/builtins.ts`](../../packages/config/src/builtins.ts), and
> how adapters use them is in [Model Resolution](../model-resolution.md#builtin-default-models).
> It follows the [12 Oct](eval-default-models-2026-10-12.md) record. Tracking issue: #329.

**In one paragraph.** Loom, Tapestry, Pattern, Weft and Warp move from Opus 5.5 to Opus 5.6, and Shuttle and Spindle from Sonnet 5.5 to Sonnet 5.6. Every list keeps the 5.5 model after 5.6, for a host that does not offer 5.6 yet. Thread stays on Haiku 5.5. Each 5.6 model ran against the 5.5 model it replaces with `weave eval compare-models`, five repeats, builtin prompts only, and the same pinned judge. Weft, Shuttle, Spindle and Pattern clear the publication bar steps a comparison can check. Pattern gets cheaper: Opus 5.6 costs about 28% less per attempt there. Loom fails the per-case guard, and the failures inspected are a scorer defect, not a wrong route (#331). Tapestry and Warp have no clean comparison: most of their attempts were refused with HTTP 402 when the OpenRouter balance ran low. The maintainer chose to move all seven builtins on this evidence, in a reviewed release. The published model lists move only the agents that cleared the bar (see [What the published lists may change](#what-the-published-lists-may-change)). The runs cost about **$24**, judge included.

## Setup

| | |
| --- | --- |
| Commit | `ef1badd` (the branch commit of #330, squashed as `65e0f7b8`): both 5.6 models in the eval matrix, builtins still on 5.5 |
| Judge | TypeSafe Jev, `typesafe/jev-1.13-20260917`, as in every earlier record |
| Design | `eval run --agent <suite> --model <id> --track text --repeat 5`, one unit per suite and model in its own slot directory, then `eval compare-models <current run> <candidate run> --current <5.5 id> --candidate <5.6 id>` |
| Config mode | `builtin` for every run |
| Suites | `loom-routing` (15 text cases), `tapestry-execution` (13), `pattern-planning` (12), `weft-review` (12), `warp-security` (12), `shuttle-execution` (12), `spindle-tools` (12). `tapestry-category-routing` (10 cases) was left out: it is below the bar's 12, and `tapestry-execution` covers Tapestry. |
| Prices | Identical for both versions on OpenRouter: Opus $4/$20 and Sonnet $2/$10 per million input/output tokens. A difference in cost per attempt comes from output length. |

## Results

Attempts passed, out of the attempts scored. The bracket is the 95% Wilson interval. Cost is the model calls per *scored* attempt, from the score files' OpenRouter-reported usage; judge calls cost about $0.0001 per attempt for every model.

| Agent | Suite (cases) | Opus/Sonnet 5.5 | 5.6 | Fisher, Holm-adjusted | Per-case guard | Bar steps a comparison checks | Cost per attempt |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Weft | weft-review (12) | Opus 5.5 60/60 100% [94–100] | **Opus 5.6 60/60** 100% [94–100] | p = 1.000 | passed | PASS | $0.0247 → $0.0192 |
| Pattern | pattern-planning (12) | Opus 5.5 42/46 91% [80–97], 14 errored | **Opus 5.6 38/39** 97% [87–100], 21 errored | p = 0.369 | passed | PASS | $0.087 → $0.063 |
| Shuttle | shuttle-execution (12) | Sonnet 5.5 59/60 98% [91–100] | **Sonnet 5.6 59/60** 98% [91–100] | p = 1.000 | passed | PASS | $0.0151 → $0.0141 |
| Spindle | spindle-tools (12) | Sonnet 5.5 60/60 100% [94–100] | **Sonnet 5.6 59/60** 98% [91–100] | p = 1.000 | passed | PASS, but see step 4 below | $0.0105 → $0.0115 |
| Loom | loom-routing (15) | Opus 5.5 72/75 96% [89–99] | Opus 5.6 68/75 91% [82–95] | p = 0.327 | **failed** on 2 cases (scorer defect, #331) | FAIL | $0.0226 → $0.0216 |
| Tapestry | tapestry-execution (13) | Opus 5.5 16/17, 48 errored | Opus 5.6 21/22, 43 errored | p = 1.000 | not checked on 4 cases (every attempt errored) | FAIL (too few scored) | about $0.040 → $0.034 |
| Warp | warp-security (12) | Opus 5.5 15/15, 45 errored | Opus 5.6 23/23, 37 errored | p = 1.000 | not checked on 3 cases (every attempt errored) | FAIL (too few scored) | about $0.037 → $0.030 |

Every errored attempt was an OpenRouter HTTP 402 (Payment Required): see [Errored attempts](#errored-attempts-http-402). A re-run of Loom, Tapestry and Warp at lower concurrency hit the same wall: Tapestry 8/9 → 15/16 and Warp 17/17 → 17/17, with 43–56 attempts errored per run. Loom's row is a third run at concurrency 1, two calls in flight, with no attempt errored.

Cases that did not pass 5/5 (Loom from its clean run):

| Suite | Case | 5.5 | 5.6 |
| --- | --- | --- | --- |
| loom-routing | `loom-route-spindle-research-oauth-pkce` | 5/5 | 2/5 |
| loom-routing | `loom-route-thread-explore-auth-flow` | 4/5 | 2/5 |
| loom-routing | `loom-route-spindle-boundary-internal-exploration` | 4/5 | 4/5 |
| loom-routing | `loom-route-thread-boundary-prehop-then-implement` | 4/5 | 5/5 |
| pattern-planning | `pattern-plan-release-checklist` | 0/3 | 2/3 |
| pattern-planning | `pattern-plan-verify-by-per-criterion` | 4/5 | 5/5 |
| shuttle-execution | `shuttle-execution-reports-unverified` | 4/5 | 5/5 |
| shuttle-execution | `shuttle-execution-report-tests-and-assumptions` | 5/5 | 4/5 |
| spindle-tools | `spindle-tools-citations-facts-confidence` | 5/5 | 4/5 |

## Reading it

- **Weft, Shuttle: a tie, and 5.6 is cheaper.** Neither suite can show a gain at the top of its range. Both clear the bar with cost as the reason to change (step 4): 5.6 costs less per attempt on both.
- **Pattern: the clearest case for 5.6.** No significant difference in score, with one more case passing more often on 5.6. Opus 5.6 wrote shorter plans, at about 28% less per attempt, and Pattern is the most expensive agent per attempt by far. About a third of Pattern's attempts errored (402), so its counts are lower than five per case, but every case had scored attempts on both models and the guard passed.
- **Spindle: a tie that costs more.** Sonnet 5.6 is not significantly better (59/60 against 60/60) and costs about 10% more per attempt, so it fails step 4 (a change that is not a score gain must not raise cost). The builtin moves to 5.6 anyway, as a maintainer decision in a reviewed release, so that Shuttle and Spindle stay on one Sonnet. The published list keeps Spindle on 5.5.
- **Loom: the guard failure is the scorer, not the route.** A raw re-run of `loom-route-thread-explore-auth-flow` on Opus 5.6 failed 2/5, and both failures route to `thread`, the expected agent. They also rule out the others as "**Not needed for this task:** `shuttle` and `pattern`: …" or "**Not `shuttle` or `pattern`:** …". The routing extractor reads neither phrasing as a negation, so it records `shuttle` as the primary route and `thread` as an exploratory pre-hop, and scores routing 0 while the judge passes the rationale at 0.96. `loom-route-spindle-research-oauth-pkce` was not inspected (no raw artifacts on that run) and may share the cause. #331 tracks the fix and a re-run. Until then, Loom is unmeasured on 5.6, not worse.
- **Tapestry and Warp: unmeasured.** No scored attempt shows a drop, but there are too few to tell. The guard couldn't check 4 and 3 cases at all.

## Errored attempts (HTTP 402)

OpenRouter returned `402 Payment Required` for most Opus attempts once the account balance fell to roughly $10–20 with several Opus calls in flight, though single calls still succeeded. The eval client asks for up to 16,384 completion tokens, which at Opus prices is about $0.33 of headroom per call. The first batch ran six units at concurrency 4 from about $28 with no errors. The second ran eight Opus units at concurrency 4, 32 calls in flight, and errored on 14–53 attempts per unit. A re-run from about $12 at concurrency 2 did no better. Loom then ran cleanly at concurrency 1. The runner reports these as errored, `model-http-failure`, and leaves them out of the pass rate, which is correct. Two things made them slow to diagnose:

- The score files and run log record only `model-http-failure`. The status code is kept only with `--raw-artifacts`.
- `compare-models` averages cost over every attempt, errored ones included at $0, so its cost per attempt understates suites with many errors (Warp showed $0.0093 against about $0.037 per scored attempt). The costs in the table above are per scored attempt.

When the balance is low, run Opus suites one or two units at a time at `--concurrency 1`.

## What the published lists may change

Spec 39's [publication bar](../specs/39-spec-model-recommendations/39-spec-model-recommendations.md#publication-bar) decides which agents a tryweave.io list may move. Agents that don't clear it keep their builtin lists there and change only through a release:

| Agent | Builtin (this release) | Published list |
| --- | --- | --- |
| Weft, Pattern | Opus 5.6, then Opus 5.5 | Opus 5.6, then Opus 5.5 |
| Shuttle | Sonnet 5.6, then Sonnet 5.5 | Sonnet 5.6, then Sonnet 5.5 |
| Spindle | Sonnet 5.6, then Sonnet 5.5 | Sonnet 5.5 (fails step 4) |
| Loom, Tapestry, Warp | Opus 5.6, then Opus 5.5 | Opus 5.5 (not measured cleanly) |
| Thread | unchanged | unchanged |

Steps 5–8 are outside `compare-models`, as in every earlier default-model record: trajectory cases on the candidates, `weave models check --expect` against the catalog fixtures (run with the list change on the website), and a published run on tryweave.io.

## Bundles

The bundles are local and are not in the repository. Each unit ran in its own slot directory under `eval-bundles/slots/` (gitignored), one per suite and model, with its `run.log`. `d1222/` holds the first two batches (all seven suites), `d1222b/` the concurrency-2 re-run of Loom, Tapestry and Warp, `d1222c/` the clean Loom run, and `diag-loom/` the `--raw-artifacts` re-run of the Loom case.
