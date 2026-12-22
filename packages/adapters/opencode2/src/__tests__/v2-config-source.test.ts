/**
 * Scenarios in `tests/adapters/opencode2.scenario.test.ts` cover what a
 * user observes of this adapter.
 *
 * Kept: the exact-byte source cache and its per-attempt limits. A
 * scenario sees only whether the catalog was rebuilt; it cannot see that the
 * config and prompt readers shared one read, and reaching the byte and count
 * budgets would mean writing megabytes of fixture to disk.
 */

import { beforeAll, describe, expect, it } from "bun:test";
import {
  modelRecommendationsCachePaths,
  signModelRecommendations,
} from "@weaveio/weave-config";
import { errAsync, okAsync } from "neverthrow";
import { buildOpenCode2Catalog } from "../v2/catalog.js";
import {
  CatalogSourceCache,
  type CatalogSourceIo,
  MAX_CATALOG_SOURCE_BYTES,
  probeCatalogSources,
} from "../v2/config-source.js";

class MemorySourceIo implements CatalogSourceIo {
  readonly reads = new Map<string, number>();
  constructor(private readonly files: ReadonlyMap<string, Uint8Array>) {}
  exists(path: string): Promise<boolean> {
    return Promise.resolve(this.files.has(path));
  }
  readBytes(path: string) {
    this.reads.set(path, (this.reads.get(path) ?? 0) + 1);
    const bytes = this.files.get(path);
    if (bytes === undefined) return errAsync({ path, message: "missing" });
    return okAsync(bytes);
  }
}

describe("CatalogSourceCache", () => {
  it("shares exact bytes between config and prompt readers and records their hash", async () => {
    const path = "/project/.weave/shared.md";
    const io = new MemorySourceIo(
      new Map([[path, new TextEncoder().encode("same bytes")]]),
    );
    const cache = new CatalogSourceCache("/project", true, io);
    expect((await cache.configReader.read(path))._unsafeUnwrap()).toBe(
      "same bytes",
    );
    expect((await cache.promptReader.read(path))._unsafeUnwrap()).toBe(
      "same bytes",
    );
    expect(io.reads.get(path)).toBe(1);
    expect(cache.manifest()).toEqual([
      {
        path,
        exists: true,
        bytes: 10,
        sha256: new Bun.CryptoHasher("sha256")
          .update("same bytes")
          .digest("hex"),
      },
    ]);
  });

  it("masks the project config and records later creation as a missing source", async () => {
    const path = "/project/.weave/config.weave";
    const io = new MemorySourceIo(
      new Map([[path, new TextEncoder().encode("agent unsafe {}")]]),
    );
    const cache = new CatalogSourceCache("/project", false, io);
    expect(await cache.configReader.exists(path)).toBe(false);
    expect(cache.manifest()).toEqual([{ path, exists: false }]);
    expect(io.reads.size).toBe(0);
  });

  it("rejects a source larger than the per-attempt byte budget", async () => {
    const path = "/project/large";
    const io = new MemorySourceIo(
      new Map([[path, new Uint8Array(MAX_CATALOG_SOURCE_BYTES + 1)]]),
    );
    const cache = new CatalogSourceCache("/project", true, io);
    expect((await cache.promptReader.read(path)).isErr()).toBe(true);
  });

  it("detects changed, created, and unchanged sources from exact bytes", async () => {
    const existing = "/project/existing";
    const missing = "/project/missing";
    const original = new TextEncoder().encode("original");
    const manifest = [
      {
        path: existing,
        exists: true,
        bytes: original.byteLength,
        sha256: new Bun.CryptoHasher("sha256").update(original).digest("hex"),
      },
      { path: missing, exists: false },
    ];
    const unchanged = new MemorySourceIo(new Map([[existing, original]]));
    expect(
      (await probeCatalogSources(manifest, unchanged))._unsafeUnwrap(),
    ).toBe(false);
    const changed = new MemorySourceIo(
      new Map([[existing, new TextEncoder().encode("changed")]]),
    );
    expect((await probeCatalogSources(manifest, changed))._unsafeUnwrap()).toBe(
      true,
    );
    const created = new MemorySourceIo(
      new Map([
        [existing, original],
        [missing, original],
      ]),
    );
    expect((await probeCatalogSources(manifest, created))._unsafeUnwrap()).toBe(
      true,
    );
  });

  it("rejects a catalog when source existence cannot be checked", async () => {
    const io: CatalogSourceIo = {
      exists: () => Promise.reject(new Error("unreadable")),
      readBytes: (path) => errAsync({ path, message: "unreadable" }),
    };
    const result = await buildOpenCode2Catalog({
      location: "/project",
      projectConfig: true,
      models: [],
      skills: [],
      sourceIo: io,
    });
    expect(result._unsafeUnwrapErr().code).toBe("config_unavailable");
  });
});

describe("model recommendations in the catalog (Spec 39)", () => {
  const projectConfig = "/project/.weave/config.weave";
  const applied = modelRecommendationsCachePaths("stable").applied;
  const encode = (text: string) => new TextEncoder().encode(text);

  async function build(files: ReadonlyMap<string, Uint8Array>) {
    const result = await buildOpenCode2Catalog({
      location: "/project",
      projectConfig: true,
      models: [],
      skills: [],
      sourceIo: new MemorySourceIo(files),
    });
    return result._unsafeUnwrap();
  }

  it("neither reads the cache nor reports an issue without an opt-in", async () => {
    const catalog = await build(new Map());
    expect(catalog.sources.map((source) => source.path)).not.toContain(applied);
    expect(catalog.modelUpdates.state).toBe("off");
    expect(
      catalog.issues.some(
        (issue) => issue.code === "model_updates_unavailable",
      ),
    ).toBe(false);
  });

  it("records a missing applied.json as a source without an issue: nothing is fetched yet", async () => {
    const catalog = await build(
      new Map([
        [projectConfig, encode("settings { model_updates { mode auto } }")],
      ]),
    );
    expect(catalog.sources).toContainEqual({ path: applied, exists: false });
    expect(catalog.modelUpdates).toMatchObject({
      mode: "auto",
      channel: "stable",
      state: "pending",
    });
    expect(
      catalog.issues.some(
        (issue) => issue.code === "model_updates_unavailable",
      ),
    ).toBe(false);
    expect(catalog.agents.has("loom")).toBe(true);
  });

  it("keeps every agent when applied.json is corrupt, and records its bytes", async () => {
    const catalog = await build(
      new Map([
        [projectConfig, encode("settings { model_updates { mode notify } }")],
        [applied, encode("{ torn")],
      ]),
    );
    expect(catalog.issues).toContainEqual({
      code: "model_updates_unavailable",
    });
    expect(
      catalog.sources.find((source) => source.path === applied)?.exists,
    ).toBe(true);
    expect(catalog.agents.has("loom")).toBe(true);
    expect(catalog.modelUpdates.state).toBe("unavailable");
  });

  it("keeps the catalog when applied.json cannot be inspected", async () => {
    const files = new Map([
      [projectConfig, encode("settings { model_updates { mode auto } }")],
    ]);
    const memory = new MemorySourceIo(files);
    const io: CatalogSourceIo = {
      exists: (path) =>
        path === applied
          ? Promise.reject(new Error("permission denied"))
          : memory.exists(path),
      readBytes: (path) => memory.readBytes(path),
    };
    const result = await buildOpenCode2Catalog({
      location: "/project",
      projectConfig: true,
      models: [],
      skills: [],
      sourceIo: io,
    });
    const catalog = result._unsafeUnwrap();
    expect(catalog.issues).toContainEqual({
      code: "model_updates_unavailable",
    });
    expect(catalog.agents.has("loom")).toBe(true);
  });
});

describe("a promoted recommendations list (Spec 39, task 6.2)", () => {
  const projectConfig = "/project/.weave/config.weave";
  const applied = modelRecommendationsCachePaths("stable").applied;
  const encode = (text: string) => new TextEncoder().encode(text);
  const models = ["loom-a", "loom-b"].map((id) => ({
    id,
    modelID: id,
    providerID: "probe",
    name: id,
    capabilities: { tools: true, input: ["text"], output: ["text"] },
    variants: [],
    time: { released: 0 },
    cost: [],
    status: "active",
    enabled: true,
    limit: { context: 1_000, output: 1_000 },
  })) as never[];
  let keys: { publicKey: string; privateKey: string };

  beforeAll(async () => {
    const pair = (await crypto.subtle.generateKey({ name: "Ed25519" }, true, [
      "sign",
      "verify",
    ])) as CryptoKeyPair;
    const base64 = (buffer: ArrayBuffer) =>
      btoa(String.fromCharCode(...new Uint8Array(buffer)));
    keys = {
      publicKey: base64(await crypto.subtle.exportKey("raw", pair.publicKey)),
      privateKey: base64(
        await crypto.subtle.exportKey("pkcs8", pair.privateKey),
      ),
    };
  });

  const stamp = (date: Date) => date.toISOString().replace(/\.\d{3}Z$/, "Z");

  /**
   * The builtin models baseline these lists are judged against: a week ago,
   * pinned here rather than read from BUILTIN_MODELS_ISSUED, so a list issued
   * after it is still within the 90-day validity when it expires a month from
   * now, however long ago the builtins last changed.
   */
  const builtinModelsIssued = stamp(new Date(Date.now() - 7 * 24 * 3_600_000));

  /**
   * A signed envelope putting Loom on `model`, issued `hoursAgo` before a day
   * after the builtin models baseline: a smaller `hoursAgo` is a newer list,
   * and no list predates the builtins.
   */
  async function envelope(hoursAgo: number, model: string) {
    const issued = new Date(
      Date.parse(builtinModelsIssued) + (24 - hoursAgo) * 3_600_000,
    );
    const expires = new Date(Date.now() + 30 * 24 * 3_600_000);
    const payload = JSON.stringify({
      schema: 1,
      channel: "stable",
      issued: stamp(issued),
      expires: stamp(expires),
      evidence: "https://tryweave.io/evals/runs/test",
      default: { agents: { loom: { models: [model] } } },
    });
    return {
      issued: stamp(issued),
      bytes: encode(
        (
          await signModelRecommendations(payload, keys.privateKey)
        )._unsafeUnwrap(),
      ),
    };
  }

  async function build(files: Map<string, Uint8Array>) {
    const io = new MemorySourceIo(files);
    const result = await buildOpenCode2Catalog({
      location: "/project",
      projectConfig: true,
      models,
      skills: [],
      sourceIo: io,
      modelRecommendationKeys: [keys.publicKey],
      builtinModelsIssued,
    });
    return { catalog: result._unsafeUnwrap(), io };
  }

  it("records applied.json's bytes, applies the list, and sees a promotion as a change", async () => {
    const first = await envelope(2, "loom-a");
    const files = new Map([
      [projectConfig, encode("settings { model_updates { mode auto } }")],
      [applied, first.bytes],
    ]);
    const { catalog } = await build(files);
    expect(
      catalog.sources.find((source) => source.path === applied),
    ).toMatchObject({ exists: true, bytes: first.bytes.byteLength });
    expect(catalog.modelUpdates).toMatchObject({
      state: "applied",
      issued: first.issued,
      agents: ["loom"],
    });
    expect(String(catalog.agents.get("loom")?.model?.id)).toBe("loom-a");

    // Unchanged bytes: the probe finds nothing to rebuild.
    expect(
      (
        await probeCatalogSources(catalog.sources, new MemorySourceIo(files))
      )._unsafeUnwrap(),
    ).toBe(false);

    // A refresh promotes a newer list: the probe sees it, and the rebuild
    // moves Loom without any other source changing.
    const second = await envelope(1, "loom-b");
    files.set(applied, second.bytes);
    expect(
      (
        await probeCatalogSources(catalog.sources, new MemorySourceIo(files))
      )._unsafeUnwrap(),
    ).toBe(true);
    const rebuilt = (await build(files)).catalog;
    expect(rebuilt.revision).not.toBe(catalog.revision);
    expect(rebuilt.modelUpdates.issued).toBe(second.issued);
    expect(String(rebuilt.agents.get("loom")?.model?.id)).toBe("loom-b");
    // Only applied.json changed, so the change can be credited to the list.
    expect(rebuilt.baseRevision).toBe(catalog.baseRevision);
    files.set(
      projectConfig,
      encode(
        "settings { model_updates { mode auto } }\nagent loom { temperature 0.2 }",
      ),
    );
    expect((await build(files)).catalog.baseRevision).not.toBe(
      catalog.baseRevision,
    );
  });

  it("sees the first promotion after a missing applied.json as a change", async () => {
    const files = new Map([
      [projectConfig, encode("settings { model_updates { mode auto } }")],
    ]);
    const { catalog } = await build(files);
    files.set(applied, (await envelope(1, "loom-a")).bytes);
    expect(
      (
        await probeCatalogSources(catalog.sources, new MemorySourceIo(files))
      )._unsafeUnwrap(),
    ).toBe(true);
  });
});
