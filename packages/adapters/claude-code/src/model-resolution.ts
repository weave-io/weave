/**
 * Claude Code model resolution context.
 *
 * Provides a static model registry and helper to build `ModelResolutionInput`
 * for the engine's `resolveAdapterModelIntent()`.
 */

import type {
  AgentDescriptor,
  ModelResolutionInput,
} from "@weaveio/weave-engine";

/**
 * Static set of models known to be available through Claude Code.
 *
 * This is a conservative list. Claude Code may support additional models,
 * but the adapter only declares those it can confirm are available without
 * a runtime API call.
 *
 * The tier names `opus`, `sonnet` and `haiku` are accepted as entries too:
 * Claude Code maps each one to its current model, so they are always
 * available. They are what a `claude-code` model recommendations section
 * names (Spec 39), and are written through unchanged.
 */
export const CLAUDE_CODE_AVAILABLE_MODELS: Set<string> = new Set([
  "opus",
  "sonnet",
  "haiku",
  "claude-opus-5-6",
  "claude-opus-5-5",
  "claude-sonnet-5-6",
  "claude-sonnet-5-5",
  "claude-sonnet-5",
  "claude-haiku-5-5",
  "claude-haiku-4-5",
  "claude-haiku-4-5-20251001",
  "claude-sonnet-4-5",
  "claude-opus-4",
  "claude-haiku-3-5",
  "claude-sonnet-4-20250514",
  "claude-opus-4-20250918",
]);

/**
 * Builds a `ModelResolutionInput` from a Weave agent descriptor using
 * Claude Code's static model context.
 *
 * The adapter does not currently have access to a UI-selected model or
 * system default from Claude Code's runtime, so those fields are omitted.
 */
export function buildClaudeCodeModelInput(
  descriptor: AgentDescriptor,
): ModelResolutionInput {
  return {
    agentName: descriptor.name,
    agentMode: descriptor.mode,
    agentModels: descriptor.models.length > 0 ? descriptor.models : undefined,
    categoryModels: descriptor.category
      ? undefined // Category models are already merged into descriptor.models by the engine
      : undefined,
    availableModels: CLAUDE_CODE_AVAILABLE_MODELS,
  };
}
