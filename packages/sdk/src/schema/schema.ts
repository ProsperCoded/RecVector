import { z } from "zod";

// ---------------------------------------------------------------------------
// Feature mappings
// ---------------------------------------------------------------------------

const ColumnSourceSchema = z.object({
  mode: z.literal("column"),
  column: z.string().min(1),
});

const JoinSourceSchema = z.object({
  mode: z.literal("join"),
  join_table: z.string().min(1),
  entity_fk: z.string().min(1),
  feature_fk: z.string().min(1),
  feature_table: z.string().min(1),
  feature_value_column: z.string().min(1),
});

const FeatureMappingSchema = z.object({
  name: z.string().min(1),
  type: z.enum(["categorical", "multi_categorical", "numeric", "text"]),
  source: z.discriminatedUnion("mode", [ColumnSourceSchema, JoinSourceSchema]),
});

const FeatureMappingsSchema = z.object({
  from_entity_table: z.string().min(1),
  mappings: z.array(FeatureMappingSchema),
});

// ---------------------------------------------------------------------------
// Connections
// ---------------------------------------------------------------------------

const UserConnectionSchema = z.object({
  table: z.string().min(1),
  id_column: z.string().min(1),
});

const EntityConnectionSchema = z.object({
  table: z.string().min(1),
  id_column: z.string().min(1),
});

const InteractionConfigSchema = z.object({
  name: z.string().min(1),
  table: z.string().min(1),
  user_fk: z.string().min(1),
  entity_fk: z.string().min(1),
  timestamp_column: z.string().min(1),
  base_weight: z.number().min(0).max(1),
});

const SchemaConnectionsSchema = z.object({
  user: UserConnectionSchema,
  entity: EntityConnectionSchema,
  interactions: z
    .array(InteractionConfigSchema)
    .min(1, "At least one interaction is required")
    .refine(
      (items) => new Set(items.map((i) => i.name)).size === items.length,
      { message: "Interaction names must be unique" }
    ),
});

// ---------------------------------------------------------------------------
// Global feedback, aggregation, ranking
// ---------------------------------------------------------------------------

const GlobalFeedbackConfigSchema = z.object({
  name: z.string().min(1),
  table: z.string().min(1),
  entity_fk: z.string().min(1),
  aggregation: z.enum(["count", "sum", "avg"]),
});

const AggregationConfigSchema = z.object({
  batch_thresholds: z
    .record(z.string(), z.number().int().positive())
    .optional(),
  time_fallback_hours: z.number().positive().optional(),
  /**
   * Profile update strategy:
   *
   * "full_recompute" (default) - reads the last N interactions, fetches their
   * stored vectors, and computes a fresh weighted average with time decay.
   * Always produces a correct, decay-adjusted profile. Triggered by batch
   * threshold or time fallback.
   *
   * "incremental" - nudges the existing profile vector toward the new entity
   * vector using a weighted moving average. O(D) - no history read, no vector
   * DB fetch, no embedding API calls. Time decay is NOT applied on the hot path;
   * schedule periodic full_recompute jobs to re-apply decay.
   */
  profile_update_strategy: z.enum(["full_recompute", "incremental"]).optional(),
});

const RankingConfigSchema = z.object({
  similarity_weight: z.number().optional(),
  popularity_weight: z.number().optional(),
  time_decay_factor: z.number().min(0).max(1).optional(),
});

// ---------------------------------------------------------------------------
// Root schema
// ---------------------------------------------------------------------------

export const RecVectorSchemaZod = z.object({
  version: z.string().min(1),
  connections: SchemaConnectionsSchema,
  features: FeatureMappingsSchema.optional(),
  global_feedback: z.array(GlobalFeedbackConfigSchema).optional(),
  aggregation: AggregationConfigSchema.optional(),
  ranking: RankingConfigSchema.optional(),
});

// Inferred types - single source of truth
export type ColumnSource = z.infer<typeof ColumnSourceSchema>;
export type JoinSource = z.infer<typeof JoinSourceSchema>;
export type FeatureType = z.infer<typeof FeatureMappingSchema>["type"];
export type FeatureMapping = z.infer<typeof FeatureMappingSchema>;
export type FeatureMappings = z.infer<typeof FeatureMappingsSchema>;
export type UserConnection = z.infer<typeof UserConnectionSchema>;
export type EntityConnection = z.infer<typeof EntityConnectionSchema>;
export type InteractionConfig = z.infer<typeof InteractionConfigSchema>;
export type SchemaConnections = z.infer<typeof SchemaConnectionsSchema>;
export type GlobalFeedbackConfig = z.infer<typeof GlobalFeedbackConfigSchema>;
export type AggregationConfig = z.infer<typeof AggregationConfigSchema>;
export type RankingConfig = z.infer<typeof RankingConfigSchema>;
export type RecVectorSchema = z.infer<typeof RecVectorSchemaZod>;
