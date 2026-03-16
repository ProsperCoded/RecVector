// =============================================================================
// createRecEngine() - public factory function
// =============================================================================
//
// All configuration comes from recvector.config.ts by default.
// Params are optional overrides - pass nothing and it reads the config file.
// =============================================================================

import type {
  CreateRecEngineParams,
  RecEngineClient,
  EmbeddingModel,
  StorageAdapter,
  VectorDbClient,
  VectorDbConfig,
  EmbeddingConfig,
} from "../types.js";
import type { RecVectorSchema } from "../schema/schema.js";
import { validateSchema } from "../schema/validate.js";
import { RecEngine } from "./engine.js";

// Dynamic import helper - avoids compile-time deps on knex / @recvector/adapters
// eslint-disable-next-line @typescript-eslint/no-implied-eval
const dynamicImport = new Function("s", "return import(s)") as (
  s: string
) => Promise<Record<string, unknown>>;

/**
 * Creates and initializes a RecVector engine instance.
 *
 * All configuration is read from `recvector.config.ts` automatically.
 * No arguments required for the standard setup.
 *
 * @example
 * ```ts
 * // Standard usage - reads recvector.config.ts from project root
 * const rec = await createRecEngine();
 *
 * // With a specific config path
 * const rec = await createRecEngine({ configPath: '/path/to/recvector.config.ts' });
 * ```
 */
export async function createRecEngine(
  params: CreateRecEngineParams = {}
): Promise<RecEngineClient> {
  // ── 1. Load config file (unless all required fields are already provided) ──
  const needsConfig =
    !params.db || !params.schema || !params.vectorDb || !params.embeddingModel;

  let config: Record<string, unknown> = {};
  if (needsConfig) {
    config = await loadConfigFile(params.configPath);
  }

  // ── 2. Resolve schema ──────────────────────────────────────────────────────
  const schema: RecVectorSchema = validateSchema(
    params.schema ??
      (await resolveSchema(
        (config.schemaPath as string | undefined) ?? "./rec_schema.json"
      ))
  );

  // ── 3. Resolve adapters from config (or use pre-built instances) ───────────
  const adapters = await loadAdapters();

  // ── 4. Storage (Knex + KnexStorageAdapter) ─────────────────────────────────
  let storage: StorageAdapter;
  let rawDb: unknown;

  if (params.db) {
    // Power-user path: pre-built adapter passed directly
    storage = params.db as StorageAdapter;
    rawDb = params.rawDb;
  } else {
    const dbConfig = config.db as
      | { client: string; connection: unknown }
      | undefined;
    if (!dbConfig) {
      throw new Error(
        "RecVector: db config missing. Add `db: { client, connection }` to recvector.config.ts"
      );
    }

    const knex = await loadKnex();
    rawDb = knex({ client: dbConfig.client, connection: dbConfig.connection });
    const KnexStorageAdapter = adapters.KnexStorageAdapter as new (
      ...a: unknown[]
    ) => StorageAdapter & { initialize(): Promise<void> };
    storage = new KnexStorageAdapter(rawDb, schema);
    await (storage as unknown as { initialize(): Promise<void> }).initialize();
  }

  // ── 5. Vector DB ───────────────────────────────────────────────────────────
  const vectorDb = resolveVectorDb(
    params.vectorDb ?? (config.vectorDb as VectorDbConfig | VectorDbClient),
    adapters
  );

  // ── 6. Embedding model ─────────────────────────────────────────────────────
  const embedding = resolveEmbeddingModel(
    params.embeddingModel ??
      (config.embeddingModel as EmbeddingConfig | EmbeddingModel),
    adapters
  );

  const engine = new RecEngine(
    storage,
    vectorDb,
    embedding,
    schema,
    rawDb ?? params.rawDb
  );

  // Attach a destroy() method so long-lived processes (NestJS, Express) can
  // clean up the Knex pool on shutdown without needing to track rawDb themselves.
  const knexInstance = rawDb as { destroy?(): Promise<void> } | undefined;
  (engine as unknown as { destroy(): Promise<void> }).destroy = async () => {
    await knexInstance?.destroy?.();
  };

  return engine;
}

// =============================================================================
// Internal helpers
// =============================================================================

/** Load recvector.config.ts via jiti (no build step required) */
async function loadConfigFile(
  configPath?: string
): Promise<Record<string, unknown>> {
  try {
    if (configPath) {
      const { createJiti } = await dynamicImport("jiti");
      const jiti = (
        createJiti as (u: string) => {
          import(p: string): Promise<{ default: unknown }>;
        }
      )('file://');
      const mod = await jiti.import(configPath);
      return (mod as { default: Record<string, unknown> }).default ?? {};
    }

    const { findUp } = (await dynamicImport("find-up")) as {
      findUp: (files: string[]) => Promise<string | undefined>;
    };
    const { createJiti } = (await dynamicImport("jiti")) as {
      createJiti: (u: string) => {
        import(p: string): Promise<{ default: unknown }>;
      };
    };

    const found = await findUp(["recvector.config.ts", "recvector.config.js"]);
    if (!found) {
      throw new Error(
        "No recvector.config.ts found. Create one in your project root or pass params directly to createRecEngine()."
      );
    }

    const jiti = createJiti('file://');
    const mod = await jiti.import(found);
    return (mod as { default: Record<string, unknown> }).default ?? {};
  } catch (err) {
    if ((err as { message?: string }).message?.includes("recvector.config"))
      throw err;
    throw new Error(
      `RecVector: failed to load config - ${(err as Error).message ?? err}`
    );
  }
}

/** Load schema from a file path or return the object as-is */
async function resolveSchema(
  schemaPathOrObject: string | object
): Promise<unknown> {
  if (typeof schemaPathOrObject === "object") return schemaPathOrObject;

  const { readFile } = await import("node:fs/promises");
  const { resolve } = await import("node:path");

  // Try the path as-is first, then relative to cwd
  const candidates = [
    schemaPathOrObject,
    resolve(process.cwd(), schemaPathOrObject),
    resolve(process.cwd(), "..", schemaPathOrObject),
  ];

  for (const candidate of candidates) {
    try {
      const raw = await readFile(candidate, "utf-8");
      return JSON.parse(raw);
    } catch {
      // try next
    }
  }

  throw new Error(
    `RecVector: could not load schema from "${schemaPathOrObject}". ` +
      `Set schemaPath in recvector.config.ts to the correct path.`
  );
}

/** Dynamically load @recvector/adapters */
async function loadAdapters(): Promise<Record<string, unknown>> {
  try {
    return await dynamicImport("@recvector/adapters");
  } catch {
    throw new Error(
      "RecVector: @recvector/adapters is not installed. Run: pnpm add @recvector/adapters"
    );
  }
}

/** Dynamically load knex */
async function loadKnex(): Promise<(config: unknown) => unknown> {
  try {
    const m = await dynamicImport("knex");
    return (m.default ?? m) as (config: unknown) => unknown;
  } catch {
    throw new Error("RecVector: knex is not installed. Run: pnpm add knex");
  }
}

/** Resolve vectorDb: accept instance, VectorDbConfig, or flat shorthand */
function resolveVectorDb(
  vectorDbOrConfig: unknown,
  adapters: Record<string, unknown>
): VectorDbClient {
  if (!vectorDbOrConfig) {
    throw new Error(
      "RecVector: vectorDb config missing. Add `vectorDb` to recvector.config.ts"
    );
  }

  // Already a VectorDbClient instance
  if (
    typeof vectorDbOrConfig === "object" &&
    "upsertVectors" in (vectorDbOrConfig as object) &&
    "query" in (vectorDbOrConfig as object)
  ) {
    return vectorDbOrConfig as VectorDbClient;
  }

  // Config object - instantiate the right adapter
  const cfg = vectorDbOrConfig as VectorDbConfig;
  if (cfg.type === "chroma") {
    const ChromaVectorClient = adapters.ChromaVectorClient as new (
      ...a: unknown[]
    ) => VectorDbClient;
    return new ChromaVectorClient(cfg);
  }

  throw new Error(
    `RecVector: unsupported vectorDb type "${
      (cfg as { type?: string }).type
    }". ` + `Supported: "chroma". More adapters coming soon.`
  );
}

/** Resolve embeddingModel: accept instance or config */
function resolveEmbeddingModel(
  modelOrConfig: unknown,
  adapters: Record<string, unknown>
): EmbeddingModel {
  if (!modelOrConfig) {
    throw new Error(
      "RecVector: embeddingModel config missing. Add `embeddingModel` to recvector.config.ts"
    );
  }

  // Already an EmbeddingModel instance
  if (
    typeof modelOrConfig === "object" &&
    "embed" in (modelOrConfig as object) &&
    "embedBatch" in (modelOrConfig as object)
  ) {
    return modelOrConfig as EmbeddingModel;
  }

  // Config object - use the factory from adapters
  const createEmbeddingModel = adapters.createEmbeddingModel as (
    config: unknown
  ) => EmbeddingModel;
  if (!createEmbeddingModel) {
    throw new Error(
      "RecVector: createEmbeddingModel not found in @recvector/adapters"
    );
  }

  return createEmbeddingModel(modelOrConfig);
}
