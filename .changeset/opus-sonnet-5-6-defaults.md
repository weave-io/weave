---
"@weaveio/weave-cli": patch
"@weaveio/weave-adapter-opencode": patch
"@weaveio/weave-adapter-opencode2": patch
"@weaveio/weave-adapter-claude-code": patch
---

The builtin agents move to Claude Opus 5.6 and Sonnet 5.6, each keeping the 5.5
model as a fallback for a host that doesn't offer 5.6 yet:

| Agent | `models` |
| --- | --- |
| Loom, Tapestry, Pattern, Weft, Warp | `claude-opus-5.6`, `claude-opus-5-6`, `claude-opus-5.5`, `claude-opus-5-5`, then `gpt-6-sol` |
| Shuttle | `claude-sonnet-5.6`, `claude-sonnet-5-6`, `claude-sonnet-5.5`, `claude-sonnet-5-5`, then `gpt-6-sol` |
| Spindle | `claude-sonnet-5.6`, `claude-sonnet-5-6`, `claude-sonnet-5.5`, `claude-sonnet-5-5`, then `gpt-6-luna` |
| Thread | unchanged (Haiku 5.5) |

On Claude Code the tiers don't change (`opus`, `sonnet`, `haiku`). Model
recommendation lists issued before this change are now rejected, so an older
list can't put an agent back on 5.5. The evals are in
`docs/artifacts/eval-default-models-2026-12-22.md`.

Bundled-source: @weaveio/weave-config
