import type { RecVectorSchema } from "./schema.js";

/**
 * Applies default values to optional schema fields.
 * Called after Zod validation passes.
 */
export function applyDefaults(schema: RecVectorSchema): RecVectorSchema {
  return {
    ...schema,
    aggregation: {
      batch_thresholds: {},
      time_fallback_hours: 24,
      ...schema.aggregation,
    },
    ranking: {
      similarity_weight: 0.8,
      popularity_weight: 0.2,
      time_decay_factor: 0.95,
      ...schema.ranking,
    },
  };
}
