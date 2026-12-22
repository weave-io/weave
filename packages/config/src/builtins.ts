/// <reference path="../../../types/md.d.ts" />

import type { ConfigError, WeaveConfig } from "@weaveio/weave-core";
import { parseConfig } from "@weaveio/weave-core";
import type { Result } from "neverthrow";

// ---------------------------------------------------------------------------
// Embedded builtin prompt contents
//
// Imported as text at build time via Bun's `with { type: "text" }` import
// assertion. This embeds the file contents directly into the bundle, making
// builtin prompt resolution fully bundle-safe — no filesystem access required
// at runtime, regardless of where the bundle is executed from.
//
// This is the fix for the `import.meta.dir` bundling problem: when
// `@weaveio/weave-config` is bundled into `@weaveio/weave-adapter-opencode/dist/plugin.js`,
// `import.meta.dir` in `loader.ts` resolves to the adapter's dist directory
// rather than `packages/config/`. By embedding prompt content here, we
// eliminate the runtime filesystem dependency for builtins entirely.
// ---------------------------------------------------------------------------

import loomPrompt from "../prompts/loom.md" with { type: "text" };
import patternPrompt from "../prompts/pattern.md" with { type: "text" };
import shuttlePrompt from "../prompts/shuttle.md" with { type: "text" };
import spindlePrompt from "../prompts/spindle.md" with { type: "text" };
import tapestryPrompt from "../prompts/tapestry.md" with { type: "text" };
import threadPrompt from "../prompts/thread.md" with { type: "text" };
import warpPrompt from "../prompts/warp.md" with { type: "text" };
import weftPrompt from "../prompts/weft.md" with { type: "text" };

/**
 * When the builtin `models` lists in `BUILTIN_WEAVE_SOURCE` were last set:
 * the time of the change for #329, in UTC.
 *
 * A published model recommendations list issued before this is rejected, so
 * an old list can never override newer builtins, even on a first opt-in or
 * with an empty cache (Spec 39). Bump it in the same change whenever a
 * builtin `models` list changes; `builtins.test.ts` pins the lists to this
 * value and fails until you do.
 */
export const BUILTIN_MODELS_ISSUED = "2026-12-22T07:29:24Z";

/**
 * Embedded builtin prompt contents, keyed by agent name.
 *
 * These are the same files referenced by `prompt_file` in
 * `BUILTIN_WEAVE_SOURCE`, but embedded at build time so that the bundle
 * does not need to read them from the filesystem at runtime.
 *
 * Used by `loader.ts` to inline prompt content into the builtin config
 * before merging, replacing `prompt_file` references with `prompt` values.
 */
export const BUILTIN_PROMPT_CONTENTS: Readonly<Record<string, string>> = {
  loom: loomPrompt,
  tapestry: tapestryPrompt,
  shuttle: shuttlePrompt,
  pattern: patternPrompt,
  thread: threadPrompt,
  spindle: spindlePrompt,
  weft: weftPrompt,
  warp: warpPrompt,
};

/**
 * The canonical `.weave` DSL source that declares all 8 built-in agents.
 *
 * This constant is the single source of truth for default agent configuration.
 * It is parsed through the same `parseConfig` pipeline used for user-authored
 * configs, validating the DSL-first principle: built-ins are just well-known
 * named entries — there is no separate code path for them.
 *
 * Prompt file paths are relative to the `prompts/` directory shipped inside
 * `packages/config/`. They are resolved to absolute paths by
 * `resolvePromptPaths()` before merging, OR replaced with embedded inline
 * content from `BUILTIN_PROMPT_CONTENTS` when running from a bundle.
 *
 * Note: `review_models` is intentionally omitted from the weft and warp
 * builtin agents. Including extra review models would increase cost for all
 * users by default. Users who want multi-model review can add `review_models`
 * to their project or global `config.weave` to override these defaults.
 *
 * Model defaults: each list is an ordered preference, and adapters use the
 * first entry their harness can run. The picks are the ones GitHub Copilot
 * offers, and every agent names one Anthropic and one OpenAI model, so a
 * harness that reaches only one vendor still gets that vendor's pick rather
 * than its own fallback. The choices, and the evals behind them, are recorded
 * in docs/artifacts/eval-default-models-*.md, the latest being
 * eval-default-models-2026-12-22.md. Each list keeps the previous version of
 * its Claude model after the current one, for a host that does not offer the
 * new one yet.
 *
 * A Claude model is named twice because catalogs spell it two ways: GitHub
 * Copilot writes `claude-opus-5.6`, Anthropic writes `claude-opus-5-6`. The
 * Copilot spelling comes first, so a Copilot host selects its own entry even
 * when an Anthropic provider is connected too. IDs carry no provider prefix:
 * OpenCode 2 resolves a bare ID only when exactly one live catalog entry
 * matches it, OpenCode V1 would write a `github-copilot/` entry without
 * checking the provider is connected, and Claude Code maps only the Anthropic
 * spelling to its aliases.
 *
 * When any `models` list below changes, set `BUILTIN_MODELS_ISSUED` to the
 * time of that change; `builtins.test.ts` fails until you do.
 */
export const BUILTIN_WEAVE_SOURCE = `
agent loom {
  description "Main orchestrator: classifies requests, routes bounded work to specialists, and sends plan-sized work to pattern; may read, write, execute, and delegate; select for requests that need coordination across several agents"
  prompt_file "loom.md"
  models ["claude-opus-5.6", "claude-opus-5-6", "claude-opus-5.5", "claude-opus-5-5", "gpt-6-sol"]
  mode primary

  tool_policy {
    read allow
    write allow
    execute allow
    network ask
    delegate allow
  }
}


agent tapestry {
  description "Plan execution coordinator: follows an approved plan task by task, delegates implementation, and verifies acceptance criteria; may read, write, execute, and delegate, but never implements itself; select to execute an existing plan"
  prompt_file "tapestry.md"
  models ["claude-opus-5.6", "claude-opus-5-6", "claude-opus-5.5", "claude-opus-5-5", "gpt-6-sol"]
  mode primary

  tool_policy {
    read allow
    write allow
    execute allow
    network deny
    delegate allow
  }
}

agent shuttle {
  description "General implementation worker: handles bounded coding, testing, debugging, and refactoring; may read, write, and run commands, but cannot delegate; select for scoped changes when no category shuttle matches the files"
  prompt_file "shuttle.md"
  models ["claude-sonnet-5.6", "claude-sonnet-5-6", "claude-sonnet-5.5", "claude-sonnet-5-5", "gpt-6-sol"]
  mode subagent

  tool_policy {
    read allow
    write allow
    execute allow
    network deny
    delegate deny
  }

  triggers [
    "Use for single-file changes, bug fixes, or clearly scoped implementation tasks"
    "Use when tests need to be written, updated, or debugged"
    "Use when a bug needs investigation and fixing in a known area"
    "Use for code cleanup, renaming, or restructuring without functional changes"
  ]
}

agent pattern {
  description "Strategic planner: turns a goal into a file-backed, sequenced plan with per-task acceptance criteria; writes plan files only and cannot execute or delegate; select before multi-file features or complex refactors"
  prompt_file "pattern.md"
  models ["claude-opus-5.6", "claude-opus-5-6", "claude-opus-5.5", "claude-opus-5-5", "gpt-6-sol"]
  mode subagent

  tool_policy {
    read allow
    write allow
    execute deny
    network deny
    delegate deny
  }

  triggers [
    "Use for multi-file features, complex refactors, or work spanning 5+ steps"
    "Use when system design decisions need to be made before implementation"
    "Use when a large goal needs to be broken into an actionable plan"
  ]
}

agent thread {
  description "Codebase explorer: traces symbols, call graphs, and data flow with exact file and line evidence; read-only, cannot execute or delegate; select for internal investigation before planning or editing"
  prompt_file "thread.md"
  models ["claude-haiku-5.5", "claude-haiku-5-5", "claude-haiku-4.5", "claude-haiku-4-5", "gpt-6-luna"]
  mode subagent

  tool_policy {
    read allow
    write deny
    execute deny
    network deny
    delegate deny
  }

  triggers [
    "Use for fast codebase exploration — read-only and cheap"
    "Use when answering 'where is X' or 'how does Y work' questions"
    "Use to gather evidence before routing to implementation agents"
  ]
}

agent spindle {
  description "External researcher: checks official documentation, specifications, and library APIs with citations; network access but no writes, execution, or delegation; select when a decision needs facts outside this repository"
  prompt_file "spindle.md"
  models ["claude-sonnet-5.6", "claude-sonnet-5-6", "claude-sonnet-5.5", "claude-sonnet-5-5", "gpt-6-luna"]
  mode subagent

  tool_policy {
    read allow
    write deny
    execute deny
    network allow
    delegate deny
  }

  triggers [
    "Use for external docs and research — read-only"
    "Use when facts need verification against official sources"
    "Use when exploring external options, libraries, or standards"
  ]
}

agent weft {
  description "Code reviewer: checks correctness, quality, and maintainability and returns an approve or request-changes verdict; read-only, cannot execute or delegate; select after non-trivial changes"
  prompt_file "weft.md"
  models ["claude-opus-5.6", "claude-opus-5-6", "claude-opus-5.5", "claude-opus-5-5", "gpt-6-sol"]
  mode subagent

  tool_policy {
    read allow
    write deny
    execute deny
    network deny
    delegate deny
  }

  triggers [
    "Use after non-trivial changes (3+ files, or when quality matters)"
    "Use as a quality gate before considering work complete"
    "Use when structured feedback is needed on plans or designs"
  ]
}

agent warp {
  description "Security auditor: checks vulnerabilities, unsafe patterns, and specification compliance and returns an approve or block verdict; read-only, cannot execute or delegate; select when changes touch auth, crypto, tokens, secrets, sessions, CORS, CSP, or input validation"
  prompt_file "warp.md"
  models ["claude-opus-5.6", "claude-opus-5-6", "claude-opus-5.5", "claude-opus-5-5", "gpt-6-sol"]
  mode subagent

  tool_policy {
    read allow
    write deny
    execute deny
    network deny
    delegate deny
  }

  triggers [
    "MANDATORY when changes touch auth, crypto, tokens, secrets, sessions, CORS, CSP, or input validation"
    "Use as security gate before shipping security-sensitive changes"
    "Use when security implications of a design need analysis"
  ]
}

workflow plan-and-execute {
  description "Research, plan, implement, and review a feature end-to-end"
  version 1

  extension_points {
    before-plan
  }

  step research {
    name "Research the codebase and external context"
    type autonomous
    agent thread
    prompt "Explore the codebase to understand the relevant area for: {{instance.goal}}"
    completion agent_signal
  }

  step external-research {
    name "Fetch external documentation if needed"
    type autonomous
    agent spindle
    prompt "Research external APIs, libraries, or standards relevant to: {{instance.goal}}"
    completion agent_signal
  }

  step plan {
    name "Create implementation plan"
    role planning
    type autonomous
    agent pattern
    prompt "Create a detailed implementation plan for: {{instance.goal}}"
    completion plan_created {
      plan_name "{{instance.slug}}"
    }
    outputs [
      { name "plan_path" description "Path to the generated plan file" }
    ]
  }

  step implement {
    name "Execute the plan"
    type autonomous
    agent tapestry
    prompt "Execute the plan at {{artifacts.plan_path}} for: {{instance.goal}}"
    completion plan_complete {
      plan_name "{{instance.slug}}"
    }
    inputs [
      { name "plan_path" description "Path to the plan to execute" }
    ]
  }

  step review {
    name "Code review"
    type gate
    agent weft
    prompt "Review all changes for: {{instance.goal}}"
    completion review_verdict
    on_reject pause
  }

  step security {
    name "Security audit"
    type gate
    agent warp
    prompt "Perform a security audit of all changes for: {{instance.goal}}"
    completion review_verdict
    on_reject pause
  }
}

workflow quick-fix {
  description "Fix a bug and get it reviewed"
  version 1

  step fix {
    name "Implement the fix"
    type autonomous
    agent shuttle
    prompt "Fix the following issue: {{instance.goal}}"
    completion agent_signal
  }

  step review {
    name "Code review"
    type gate
    agent weft
    prompt "Review the fix for: {{instance.goal}}"
    completion review_verdict
    on_reject pause
  }
}

workflow tapestry-execution {
  description "Execute an existing named plan end-to-end, then review"
  version 1

  step execute {
    name "Execute the existing plan"
    type autonomous
    agent shuttle
    prompt "Execute the existing plan named {{instance.slug}} for: {{instance.goal}}"
    completion plan_complete {
      plan_name "{{instance.slug}}"
    }
  }

  step review {
    name "Code review after execution"
    type gate
    agent weft
    prompt "Review all changes made during plan execution for: {{instance.goal}}"
    completion review_verdict
    on_reject pause
  }

  step security {
    name "Security audit after execution"
    type gate
    agent warp
    prompt "Security audit of all changes made during plan execution for: {{instance.goal}}"
    completion review_verdict
    on_reject pause
  }
}
`;

/**
 * Parse and return the built-in agent configuration.
 *
 * Calls `parseConfig(BUILTIN_WEAVE_SOURCE)` and returns the result directly.
 * An `err` result always indicates a bug in this file — the built-in DSL
 * must be valid at all times.
 *
 * @returns `ok(WeaveConfig)` with all 8 built-in agents, or
 *          `err(ConfigError[])` if the DSL is malformed (indicates a bug).
 */
export function getBuiltinConfig(): Result<WeaveConfig, ConfigError[]> {
  return parseConfig(BUILTIN_WEAVE_SOURCE);
}
