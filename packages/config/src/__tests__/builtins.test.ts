import { describe, expect, it } from "bun:test";
import { parseConfig } from "@weaveio/weave-core";
import {
  BUILTIN_MODELS_ISSUED,
  BUILTIN_WEAVE_SOURCE,
  getBuiltinConfig,
} from "../builtins.js";

describe("getBuiltinConfig", () => {
  it("describes each builtin's role, capabilities, and selection criteria", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    for (const agent of Object.values(config.agents)) {
      expect(agent.description).toContain(":");
      expect(agent.description).toContain("; select");
    }
    expect(config.agents.thread?.description).toContain("read-only");
    expect(config.agents.pattern?.description).toContain("plan files only");
    expect(typeof config.agents.shuttle?.triggers?.[0]).toBe("string");
  });

  it("(a) returns ok — not err", () => {
    const result = getBuiltinConfig();
    expect(result.isOk()).toBe(true);
  });

  it("(b) result contains exactly 8 agents", () => {
    const result = getBuiltinConfig();
    expect(result.isOk()).toBe(true);
    const config = result._unsafeUnwrap();
    const names = Object.keys(config.agents).sort();
    expect(names).toEqual(
      [
        "loom",
        "tapestry",
        "shuttle",
        "pattern",
        "thread",
        "spindle",
        "weft",
        "warp",
      ].sort(),
    );
    expect(names).toHaveLength(8);
  });

  it("(c) loom leaves temperature unset and has prompt_file loom.md", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const loom = config.agents.loom;
    expect(loom).toBeDefined();
    expect(loom?.temperature).toBeUndefined();
    expect(loom?.prompt_file).toBe("loom.md");
  });

  it("(d) shuttle leaves temperature unset and has prompt_file shuttle.md", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const shuttle = config.agents.shuttle;
    expect(shuttle).toBeDefined();
    expect(shuttle?.temperature).toBeUndefined();
    expect(shuttle?.prompt_file).toBe("shuttle.md");
  });

  it("(d2) shuttle has mode subagent (not all — shuttle is a subagent-only specialist)", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const shuttle = config.agents.shuttle;
    expect(shuttle).toBeDefined();
    expect(shuttle?.mode).toBe("subagent");
  });

  it("(e) thread leaves temperature unset", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const thread = config.agents.thread;
    expect(thread).toBeDefined();
    expect(thread?.temperature).toBeUndefined();
  });

  it("(f) pattern leaves temperature unset", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const pattern = config.agents.pattern;
    expect(pattern).toBeDefined();
    expect(pattern?.temperature).toBeUndefined();
  });

  it("all builtin agents leave temperature to the provider", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    for (const agent of Object.values(config.agents)) {
      expect(agent.temperature).toBeUndefined();
    }
  });

  it("(g) builtin config has no categories or disabled entries", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    expect(Object.keys(config.categories)).toHaveLength(0);
    expect(config.disabled.agents).toHaveLength(0);
    expect(config.disabled.hooks).toHaveLength(0);
    expect(config.disabled.skills).toHaveLength(0);
  });

  it("(g2) builtin config has 3 standard workflows", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    expect(Object.keys(config.workflows)).toHaveLength(3);
    expect(config.workflows["plan-and-execute"]).toBeDefined();
    expect(config.workflows["quick-fix"]).toBeDefined();
    expect(config.workflows["tapestry-execution"]).toBeDefined();
  });

  // ---------------------------------------------------------------------------
  // Planning workflow defaults
  // ---------------------------------------------------------------------------

  it("(g3) plan-and-execute publishes extension_points.before_plan: true", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const wf = config.workflows["plan-and-execute"];
    expect(wf).toBeDefined();
    expect(wf?.extension_points?.before_plan).toBe(true);
  });

  it("(g4) plan-and-execute has exactly one planning step with role: planning on the 'plan' step", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const wf = config.workflows["plan-and-execute"];
    expect(wf).toBeDefined();
    const planningSteps = wf?.steps.filter((s) => s.role === "planning") ?? [];
    expect(planningSteps).toHaveLength(1);
    expect(planningSteps[0]?.name).toBe("plan");
  });

  it("(g5) quick-fix does NOT publish extension_points.before_plan", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const wf = config.workflows["quick-fix"];
    expect(wf).toBeDefined();
    expect(wf?.extension_points?.before_plan).toBeUndefined();
  });

  it("(g6) tapestry-execution does NOT publish extension_points.before_plan", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const wf = config.workflows["tapestry-execution"];
    expect(wf).toBeDefined();
    expect(wf?.extension_points?.before_plan).toBeUndefined();
  });

  it("(g7) plan-and-execute planning step uses plan_created completion with plan_name template", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const wf = config.workflows["plan-and-execute"];
    const planStep = wf?.steps.find((s) => s.role === "planning");
    expect(planStep).toBeDefined();
    expect(planStep?.completion.method).toBe("plan_created");
    if (planStep?.completion.method === "plan_created") {
      expect(planStep.completion.plan_name).toBeTruthy();
    }
  });

  // ---------------------------------------------------------------------------
  // tapestry-execution: existing-plan execution contract
  // ---------------------------------------------------------------------------

  it("(g8) tapestry-execution has no planning step (role: planning)", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const wf = config.workflows["tapestry-execution"];
    expect(wf).toBeDefined();
    const planningSteps = wf?.steps.filter((s) => s.role === "planning") ?? [];
    expect(planningSteps).toHaveLength(0);
  });

  it("(g9) tapestry-execution first step uses plan_complete completion (not plan_created or agent_signal)", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const wf = config.workflows["tapestry-execution"];
    expect(wf).toBeDefined();
    const firstStep = wf?.steps[0];
    expect(firstStep).toBeDefined();
    expect(firstStep?.completion.method).toBe("plan_complete");
    if (firstStep?.completion.method === "plan_complete") {
      expect(firstStep.completion.plan_name).toBeTruthy();
    }
  });

  it("(g10) tapestry-execution first step prompt references {{instance.slug}} (existing plan)", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const wf = config.workflows["tapestry-execution"];
    expect(wf).toBeDefined();
    const firstStep = wf?.steps[0];
    expect(firstStep).toBeDefined();
    expect(firstStep?.prompt).toContain("{{instance.slug}}");
  });

  it("(g10a) tapestry-execution execute step has no inputs — it is the first step and uses {{instance.slug}}, not {{artifacts.plan_path}}", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const wf = config.workflows["tapestry-execution"];
    expect(wf).toBeDefined();
    const executeStep = wf?.steps.find((s) => s.name === "execute");
    expect(executeStep).toBeDefined();
    // No inputs: execute is the first step; no prior step can populate plan_path.
    // The prompt uses {{instance.slug}} set at workflow start.
    expect(executeStep?.inputs ?? []).toHaveLength(0);
  });

  it("(g11) builtin config has no default_workflow selector — settings has no default_workflow field", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    // settings should not have a default_workflow field
    expect(
      (config.settings as Record<string, unknown>)["default_workflow"],
    ).toBeUndefined();
  });

  it("(g12) plan-and-execute remains available as an explicit named workflow", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    expect(config.workflows["plan-and-execute"]).toBeDefined();
    // It should have a planning step (plan_created semantics)
    const wf = config.workflows["plan-and-execute"];
    const planStep = wf?.steps.find((s) => s.role === "planning");
    expect(planStep).toBeDefined();
    expect(planStep?.completion.method).toBe("plan_created");
  });

  it("(h) BUILTIN_WEAVE_SOURCE is valid DSL — parseConfig returns no errors", () => {
    const result = parseConfig(BUILTIN_WEAVE_SOURCE);
    expect(result.isOk()).toBe(true);
  });

  // ---------------------------------------------------------------------------
  // Trigger assertions
  // ---------------------------------------------------------------------------

  const SPECIALIST_AGENTS = [
    "shuttle",
    "pattern",
    "thread",
    "spindle",
    "weft",
    "warp",
  ] as const;

  const ORCHESTRATOR_AGENTS = ["loom", "tapestry"] as const;

  it("(i) specialist agents (shuttle, pattern, thread, spindle, weft, warp) each have at least one trigger", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    for (const name of SPECIALIST_AGENTS) {
      const agent = config.agents[name];
      expect(agent).toBeDefined();
      expect(agent?.triggers).toBeDefined();
      expect(agent?.triggers?.length).toBeGreaterThan(0);
    }
  });

  it("(j) orchestrator agents (loom, tapestry) do NOT have triggers", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    for (const name of ORCHESTRATOR_AGENTS) {
      const agent = config.agents[name];
      expect(agent).toBeDefined();
      // triggers should be undefined or empty for orchestrators
      const hasTriggers =
        agent?.triggers !== undefined && agent.triggers.length > 0;
      expect(hasTriggers).toBe(false);
    }
  });

  it("(k) each specialist trigger is a non-empty string", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    for (const name of SPECIALIST_AGENTS) {
      const agent = config.agents[name];
      expect(agent).toBeDefined();
      const triggers = agent?.triggers ?? [];
      expect(triggers.length).toBeGreaterThan(0);
      for (const t of triggers) {
        expect(t.trim().length).toBeGreaterThan(0);
      }
    }
  });
});

describe("BUILTIN_MODELS_ISSUED", () => {
  // A published recommendations list issued before BUILTIN_MODELS_ISSUED is
  // rejected (Spec 39), so the constant must move whenever a builtin `models`
  // list does. If this test fails, set BUILTIN_MODELS_ISSUED in builtins.ts to
  // the UTC time of your change and update both values below together.
  it("is bumped whenever a builtin models list changes", () => {
    const config = getBuiltinConfig()._unsafeUnwrap();
    const models = Object.fromEntries(
      Object.entries(config.agents)
        .map(([name, agent]) => [name, agent.models ?? []] as const)
        .sort(([a], [b]) => a.localeCompare(b)),
    );
    expect({ issued: BUILTIN_MODELS_ISSUED, models }).toEqual({
      issued: "2026-12-22T07:29:24Z",
      models: {
        loom: [
          "claude-opus-5.6",
          "claude-opus-5-6",
          "claude-opus-5.5",
          "claude-opus-5-5",
          "gpt-6-sol",
        ],
        pattern: [
          "claude-opus-5.6",
          "claude-opus-5-6",
          "claude-opus-5.5",
          "claude-opus-5-5",
          "gpt-6-sol",
        ],
        shuttle: [
          "claude-sonnet-5.6",
          "claude-sonnet-5-6",
          "claude-sonnet-5.5",
          "claude-sonnet-5-5",
          "gpt-6-sol",
        ],
        spindle: [
          "claude-sonnet-5.6",
          "claude-sonnet-5-6",
          "claude-sonnet-5.5",
          "claude-sonnet-5-5",
          "gpt-6-luna",
        ],
        tapestry: [
          "claude-opus-5.6",
          "claude-opus-5-6",
          "claude-opus-5.5",
          "claude-opus-5-5",
          "gpt-6-sol",
        ],
        thread: [
          "claude-haiku-5.5",
          "claude-haiku-5-5",
          "claude-haiku-4.5",
          "claude-haiku-4-5",
          "gpt-6-luna",
        ],
        warp: [
          "claude-opus-5.6",
          "claude-opus-5-6",
          "claude-opus-5.5",
          "claude-opus-5-5",
          "gpt-6-sol",
        ],
        weft: [
          "claude-opus-5.6",
          "claude-opus-5-6",
          "claude-opus-5.5",
          "claude-opus-5-5",
          "gpt-6-sol",
        ],
      },
    });
  });

  it("is an ISO 8601 UTC timestamp", () => {
    expect(new Date(BUILTIN_MODELS_ISSUED).toISOString()).toBe(
      "2026-12-22T07:29:24.000Z",
    );
  });
});
