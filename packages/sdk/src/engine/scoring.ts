// =============================================================================
// Recommendation scoring - similarity + popularity blend
// =============================================================================

import type {
  VectorQueryResult,
  EntityStats,
  Recommendation,
} from "../types.js";
import type { RankingConfig } from "../schema/schema.js";

/**
 * Blends vector similarity score with popularity signal.
 *
 * score = α × similarity + β × log(1 + totalInteractions)
 *
 * where α = similarity_weight, β = popularity_weight (defaults: 0.8 / 0.2).
 */
export function scoreResults(
  vectorResults: VectorQueryResult[],
  statsMap: Map<string, EntityStats>,
  ranking: RankingConfig
): Recommendation[] {
  const alpha = ranking.similarity_weight ?? 0.8;
  const beta = ranking.popularity_weight ?? 0.2;

  return vectorResults.map((r) => {
    const stats = statsMap.get(r.id);
    const totalInteractions = stats
      ? Object.values(stats.feedbackCounts).reduce((a, b) => a + b, 0)
      : 0;

    const score = alpha * r.score + beta * Math.log1p(totalInteractions);

    return { entityId: r.id, score };
  });
}

/**
 * Sorts recommendations by score descending and takes top K.
 */
export function rankAndSlice(
  recs: Recommendation[],
  topK: number
): Recommendation[] {
  return recs
    .slice()
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
