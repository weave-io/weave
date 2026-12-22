---
"@weaveio/weave-cli": patch
"@weaveio/weave-adapter-opencode2": patch
"@weaveio/weave-adapter-claude-code": patch
---

Stable 0.3.1 on `latest`:

- **Opus 5.6 and Sonnet 5.6 by default.** Loom, Tapestry, Pattern, Weft and Warp run on Claude Opus 5.6, and Shuttle and Spindle on Claude Sonnet 5.6. Each list keeps the 5.5 model as a fallback for a host that doesn't offer 5.6 yet. Thread stays on Haiku 5.5, and on Claude Code the tiers don't change. The evals are in `docs/artifacts/eval-default-models-2026-12-22.md` (#329).
- **Known models.** The Claude Code adapter maps `claude-opus-5-6` to `opus` and `claude-sonnet-5-6` to `sonnet`, and the CLI's catalog fixtures list both models for Anthropic, GitHub Copilot and OpenRouter.
