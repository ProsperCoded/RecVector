/**
 * Shared bootstrap helper: loads config + schema + knex + adapters and returns
 * the raw knex instance, the vector DB client, and the rec engine.
 * Used by both `bootstrap` and `reset` commands.
 */
import type { RecVectorConfig } from '../config.js';
import type { VectorDbConfig, EmbeddingModel } from '../types.js';
import type { RecVectorSchema } from '../schema/schema.js';

type AnyRecord = Record<string, unknown>;
// eslint-disable-next-line @typescript-eslint/no-implied-eval
const dynamicImport = new Function('s', 'return import(s)') as (s: string) => Promise<AnyRecord>;

export interface EngineSetup {
  knexInstance: { destroy(): Promise<void> };
  vectorDb: { deleteAll(args?: { namespace?: string }): Promise<void> } & AnyRecord;
  rec: {
    syncEntities(p: AnyRecord): Promise<void>;
    bootstrapProfiles(p: AnyRecord): Promise<void>;
  };
}

export async function setupEngine(config: RecVectorConfig): Promise<{
  knexInstance: { destroy(): Promise<void> };
  vectorDb: AnyRecord;
  rec: AnyRecord;
  schema: AnyRecord;
}> {
  const { readFile } = await import('node:fs/promises');
  const { validateSchema } = await import('../schema/validate.js');
  const { createRecEngine } = await import('../engine/create.js');

  let knex: (config: unknown) => { destroy(): Promise<void> };
  let adapters: AnyRecord;

  try {
    const m = await dynamicImport('knex') as { default: typeof knex };
    knex = m.default;
  } catch {
    console.error('Error: knex is not installed. Run: pnpm add knex');
    process.exit(1);
  }
  try {
    adapters = await dynamicImport('@recvector/adapters');
  } catch {
    console.error('Error: @recvector/adapters is not installed. Run: pnpm add @recvector/adapters');
    process.exit(1);
  }

  let schema: AnyRecord;
  try {
    const raw = await readFile(config.schemaPath, 'utf-8');
    schema = validateSchema(JSON.parse(raw)) as AnyRecord;
  } catch (err) {
    console.error(`Error loading schema from ${config.schemaPath}:`, err);
    process.exit(1);
  }

  const knexInstance = knex!({ client: config.db.client, connection: config.db.connection });

  const { KnexStorageAdapter, ChromaVectorClient, createEmbeddingModel } = adapters!;

  const storage = new (KnexStorageAdapter as new (...a: unknown[]) => { initialize(): Promise<void> })(knexInstance, schema);
  await storage.initialize();

  const vectorDbConfig = (config as { vectorDb?: unknown }).vectorDb;
  if (!vectorDbConfig) {
    console.error('Error: config.vectorDb is required. Add it to recvector.config.ts');
    await knexInstance.destroy();
    process.exit(1);
  }

  const embeddingConfig = (config as { embeddingModel?: unknown }).embeddingModel;
  if (!embeddingConfig) {
    console.error('Error: config.embeddingModel is required. Add it to recvector.config.ts');
    await knexInstance.destroy();
    process.exit(1);
  }

  const vectorDb = ('upsertVectors' in (vectorDbConfig as object)
    ? vectorDbConfig
    : new (ChromaVectorClient as new (...a: unknown[]) => unknown)(vectorDbConfig)) as AnyRecord;

  const embeddingModel = ('embed' in (embeddingConfig as object)
    ? embeddingConfig
    : (createEmbeddingModel as (c: unknown) => unknown)(embeddingConfig)) as EmbeddingModel;

  const rec = await createRecEngine({
    db: storage,
    rawDb: knexInstance,
    schema: schema as RecVectorSchema,
    vectorDb: vectorDb as unknown as VectorDbConfig,
    embeddingModel,
  }) as unknown as AnyRecord;

  return { knexInstance, vectorDb, rec, schema };
}
