---
"@weaveio/weave-adapter-claude-code": patch
"@weaveio/weave-cli": patch
---

Claude Opus 5.6 and Claude Sonnet 5.6 are known models. The Claude Code adapter
maps `claude-opus-5-6` to the `opus` tier and `claude-sonnet-5-6` to `sonnet`,
and the CLI's model catalogs list them for Anthropic (`claude-opus-5-6`,
`claude-sonnet-5-6`), GitHub Copilot (`claude-opus-5.6`, `claude-sonnet-5.6`)
and OpenRouter (`anthropic/claude-opus-5.6`, `anthropic/claude-sonnet-5.6`).
