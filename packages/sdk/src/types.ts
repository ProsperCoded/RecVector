// =============================================================================
// RecVector SDK - Core Type Definitions
//
// Schema types (RecVectorSchema, InteractionConfig, etc.) are defined in
// src/schema/schema.ts and inferred from Zod - see that file for the source
// of truth on the JSON mapping layer.
// =============================================================================

// -----------------------------------------------------------------------------
// 1. Vector DB Adapter Interface ("Chroma-first, multi-vector-ready")
// -----------------------------------------------------------------------------

export interface VectorQueryResult {
  id: string;
  score: number;
  metadata?: Record<string, unknown>;
}

export interface VectorDbClient {
  upsertVectors(args: {
    ids: string[];
    vectors: number[][];
    metadata?: Record<string, unknown>[];
    namespace?: string;
  }): Promise<void>;

  query(args: {
    vector: number[];
    topK: number;
    filter?: Record<string, unknown>;
    namespace?: string;
  }): Promise<VectorQueryResult[]>;

  /**
   * Fetch stored vectors by ID. Used during profile computation so the engine
   * reuses the exact vectors already in the vector DB rather than re-embedding
   * from scratch (which would produce subtly different values and waste API calls).
   */
  fetchByIds(args: {
    ids: string[];
    namespace?: string;
  }): Promise<Array<{ id: string; vector: number[] }>>;

  delete(args: { ids: string[]; namespace?: string }): Promise<void>;

  /**
   * Delete all vectors in the given namespace (or the default collection if no
   * namespace is specified). Used by `recvector reset --entities` to wipe the
   * vector DB clean before a re-bootstrap.
   */
  deleteAll(args?: { namespace?: string }): Promise<void>;
}

export interface IndexConfig {
  metric: "cosine" | "dot" | "l2";
  dimensions: number;
}

/** Chroma vector DB config */
export interface ChromaVectorDbConfig {
  type: "chroma";
  /** Chroma server URL, e.g. "http://localhost:8000" */
  url: string;
  /** Collection name to use for entity vectors */
  collection: string;
  index?: IndexConfig;
  namespace?: string;
}

/**
 * Vector DB configuration - currently only Chroma is supported.
 * Future adapters (Pinecone, Weaviate, Milvus) will add new union members.
 */
export type VectorDbConfig = ChromaVectorDbConfig; // ChromaVectorDbConfig | PineconeVectorDbConfig | WeaviateVectorDbConfig | MilvusVectorDbConfig | etc.

// -----------------------------------------------------------------------------
// 2. Storage (SQL DB) Adapter Interface
// -----------------------------------------------------------------------------

export interface Interaction {
  entityId: string;
  type: string;
  timestamp: Date;
}

export interface Entity {
  entityId: string;
  features: Record<string, unknown>;
}

export interface EntityStats {
  entityId: string;
  feedbackCounts: Record<string, number>;
}

export interface UserProfile {
  userId: string;
  embedding: number[];
  lastUpdated: Date;
  version: string;
  interactionCountSinceUpdate: number;
  /**
   * Accumulated interaction weight used by the incremental update strategy.
   * Tracks the total weight of all nudges applied so far, so new interactions
   * are blended in with the correct proportion. Not used in full_recompute mode.
   * Defaults to 1.0 when absent (treats existing profiles gracefully).
   */
  accumulatedWeight?: number;
}

export interface StorageAdapter {
  fetchUserInteractions(userId: string, since?: Date): Promise<Interaction[]>;
  fetchEntityById(entityId: string): Promise<Entity | null>;
  fetchEntitiesBatch(entityIds: string[]): Promise<Entity[]>;
  fetchEntityStats(entityId: string): Promise<EntityStats | null>;
  upsertUserProfile(profile: UserProfile): Promise<void>;
  fetchUserProfile(userId: string): Promise<UserProfile | null>;
  incrementInteractionCounter(
    userId: string,
    interactionType: string
  ): Promise<number>;
}

// -----------------------------------------------------------------------------
// 3. Embedding Model Interface
// -----------------------------------------------------------------------------

export type EmbeddingProvider = "openai" | "gemini" | "huggingface" | "custom";

export interface EmbeddingConfig {
  provider: EmbeddingProvider;
  apiKey?: string;
  model: string;
  dimensions: number;
}

export interface EmbeddingModel {
  embed(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
}

// -----------------------------------------------------------------------------
// 4. Public SDK Surface
// -----------------------------------------------------------------------------

import type { RecVectorSchema } from "./schema/schema.js";

export interface AggregateStorageConfig {
  mode: "sdk_managed" | "custom";
  tablePrefix?: string;
}

/**
 * All params are optional - if omitted, createRecEngine() reads recvector.config.ts
 * from the project root automatically (same file the CLI uses).
 *
 * Pass params only when you need to override specific values from the config file,
 * or when you're not using a recvector.config.ts at all.
 */
export interface CreateRecEngineParams {
  /** Override the config file path (default: auto-discovered via find-up) */
  configPath?: string;
  // ── low-level overrides (rarely needed) ─────────────────────────────────
  /** Pre-built StorageAdapter - skips internal Knex setup */
  db?: unknown;
  /** Raw Knex instance - needed for syncEntities/bootstrapProfiles */
  rawDb?: unknown;
  schema?: RecVectorSchema;
  vectorDb?: VectorDbConfig | VectorDbClient;
  embeddingModel?: EmbeddingConfig | EmbeddingModel;
  aggregateStorage?: AggregateStorageConfig;
}

export interface LogInteractionParams {
  userId: string;
  entityId: string;
  type: string;
  timestamp?: Date;
  metadata?: Record<string, unknown>;
}

export interface RecommendFilters {
  excludeEntityIds?: string[];
  namespace?: string;
  [key: string]: unknown;
}

export interface RecommendParams {
  userId: string;
  topK: number;
  filters?: RecommendFilters;
  /**
   * MMR lambda - controls relevance vs diversity trade-off.
   * 1.0 = pure relevance (default), 0.5 = balanced, 0.0 = pure diversity.
   */
  lambda?: number;
  /**
   * Perturbation epsilon - adds small random noise to the query vector so
   * result ranking varies slightly between calls for the same user.
   * 0 = deterministic (default), 0.1 = subtle variation, 0.3 = noticeable variation.
   */
  exploration?: number;
}

export interface Recommendation {
  entityId: string;
  score: number;
  explanation?: string;
}

export interface UpsertEntityParams {
  entityId: string;
  features: Record<string, unknown>;
}

export interface SyncEntitiesParams {
  batchSize?: number;
  concurrency?: number;
  force?: boolean;
  onProgress?: (processed: number, total: number) => void;
}

export interface BootstrapProfilesParams {
  concurrency?: number;
  force?: boolean;
  onProgress?: (processed: number, total: number) => void;
}

export interface RecEngineClient {
  logInteraction(params: LogInteractionParams): Promise<void>;
  recommend(params: RecommendParams): Promise<Recommendation[]>;
  upsertEntity(params: UpsertEntityParams): Promise<void>;
  syncEntities(params?: SyncEntitiesParams): Promise<void>;
  updateUserProfile(userId: string): Promise<void>;
  bootstrapProfiles(params?: BootstrapProfilesParams): Promise<void>;
  /** Release the internal Knex connection pool. Call on app shutdown. */
  destroy(): Promise<void>;
}

// -----------------------------------------------------------------------------
// 5. Typed Errors
// -----------------------------------------------------------------------------

export class RecVectorError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = "RecVectorError";
  }
}

export class SchemaValidationError extends RecVectorError {
  readonly field: string | undefined;
  constructor(message: string, field?: string) {
    super(message);
    this.name = "SchemaValidationError";
    this.field = field;
  }
}

export class DbAdapterError extends RecVectorError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = "DbAdapterError";
  }
}

export class VectorDbError extends RecVectorError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = "VectorDbError";
  }
}

export class EmbeddingError extends RecVectorError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = "EmbeddingError";
  }
}
