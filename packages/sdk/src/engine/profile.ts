// =============================================================================
// Profile computation - weighted average embedding with time decay
// =============================================================================

import type { Interaction, Entity } from "../types.js";
import type { RankingConfig } from "../schema/schema.js";

/**
 * Computes a weighted average of entity embeddings, where each weight
 * is base_weight × time_decay_factor^(age_in_days).
 *
 * Returns null if no valid embeddings are provided (cold-start case).
 */
export function computeWeightedEmbedding(
  interactions: Array<{
    interaction: Interaction;
    embedding: number[];
    baseWeight: number;
  }>,
  ranking: RankingConfig,
  now: Date = new Date()
): number[] | null {
  if (interactions.length === 0) return null;

  const decayFactor = ranking.time_decay_factor ?? 0.95;
  const dims = interactions[0]!.embedding.length;
  const result = new Array<number>(dims).fill(0);
  let totalWeight = 0;

  for (const { interaction, embedding, baseWeight } of interactions) {
    const ageMs = now.getTime() - interaction.timestamp.getTime();
    const ageDays = ageMs / (1000 * 60 * 60 * 24);
    const weight = baseWeight * Math.pow(decayFactor, ageDays);

    for (let i = 0; i < dims; i++) {
      result[i]! += embedding[i]! * weight;
    }
    totalWeight += weight;
  }

  if (totalWeight === 0) return null;

  return result.map((v) => v / totalWeight);
}

/**
 * Incrementally nudges an existing profile vector toward a new entity vector.
 *
 * new_profile = (old_vector × old_weight + new_entity_vector × new_weight)
 *               ────────────────────────────────────────────────────────────
 *                             (old_weight + new_weight)
 *
 * This is O(D) - no history read, no vector DB fetch, no embedding API calls.
 * Time decay is NOT applied on the hot path; run periodic full_recompute jobs
 * to re-apply decay and keep the profile accurate over time.
 *
 * Returns the existing vector unchanged if dimensions don't match (entity not
 * yet synced to vector DB) or if there is no existing profile yet.
 */
export function incrementalProfileUpdate(args: {
  existingProfile: number[] | null;
  existingWeight: number;
  newEntityVector: number[];
  newWeight: number;
}): { vector: number[]; weight: number } {
  const { existingProfile, existingWeight, newEntityVector, newWeight } = args;

  // No existing profile - the new entity vector becomes the starting point
  if (!existingProfile || existingProfile.length === 0) {
    return { vector: newEntityVector.slice(), weight: newWeight };
  }

  // Dimension mismatch - entity not yet in vector DB, skip
  if (existingProfile.length !== newEntityVector.length) {
    return { vector: existingProfile, weight: existingWeight };
  }

  const totalWeight = existingWeight + newWeight;
  const result = existingProfile.map(
    (v, i) =>
      (v * existingWeight + newEntityVector[i]! * newWeight) / totalWeight
  );

  return { vector: result, weight: totalWeight };
}

// =============================================================================
// Cosine similarity helpers
// =============================================================================

/** Dot product of two equal-length vectors */
function dot(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i]! * b[i]!;
  return sum;
}

/** L2 norm of a vector */
function norm(v: number[]): number {
  return Math.sqrt(dot(v, v));
}

/** Cosine similarity in [-1, 1] */
export function cosineSimilarity(a: number[], b: number[]): number {
  const n = norm(a) * norm(b);
  if (n === 0) return 0;
  return dot(a, b) / n;
}

// =============================================================================
// Perturbation - add small controlled noise to a query vector
// =============================================================================

/**
 * Returns a slightly perturbed copy of `vector` by adding a random unit vector
 * scaled by `epsilon`. The result is re-normalised so cosine similarity still
 * makes sense.
 *
 * Small epsilon (0.05–0.15) shifts the query direction by ~3–9 degrees in
 * high-dimensional space - enough to vary result ranking without leaving the
 * user's interest neighbourhood.
 */
export function perturbVector(vector: number[], epsilon: number): number[] {
  if (epsilon <= 0) return vector;
  const dims = vector.length;

  // Random Gaussian noise vector
  const noise = Array.from({ length: dims }, () => {
    // Box-Muller for approximately Gaussian samples
    const u1 = Math.random() || 1e-10;
    const u2 = Math.random();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  });

  // Normalise noise to unit length
  const noiseNorm = norm(noise);
  const unitNoise = noise.map((v) => v / noiseNorm);

  // Perturbed vector: original + ε * unit_noise
  const perturbed = vector.map((v, i) => v + epsilon * unitNoise[i]!);

  // Re-normalise so it lives on the unit sphere (cosine metric)
  const perturbedNorm = norm(perturbed);
  return perturbed.map((v) => v / perturbedNorm);
}

// =============================================================================
// MMR - Maximal Marginal Relevance re-ranking
// =============================================================================

export interface MmrCandidate {
  id: string;
  /** Relevance score from vector DB (higher = more relevant to profile) */
  relevanceScore: number;
  /** Full embedding vector - needed to compute inter-item similarity */
  vector: number[];
}

/**
 * Greedy MMR re-ranking.
 *
 * At each step picks the candidate that maximises:
 *   MMR(i) = λ × relevance(i) - (1 - λ) × max_j similarity(i, selected_j)
 *
 * λ = 1.0 → pure relevance (same as original ranking)
 * λ = 0.5 → balanced relevance + diversity (default)
 * λ = 0.0 → pure diversity
 *
 * Time complexity: O(topK × candidates × dimensions) - negligible for typical values.
 */
export function mmrRerank(
  candidates: MmrCandidate[],
  topK: number,
  lambda: number
): MmrCandidate[] {
  if (candidates.length === 0) return [];
  const k = Math.min(topK, candidates.length);

  const selected: MmrCandidate[] = [];
  const remaining = [...candidates];

  while (selected.length < k && remaining.length > 0) {
    let bestIdx = 0;
    let bestScore = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i]!;

      // Diversity penalty: similarity to the most similar already-selected item
      const maxSim =
        selected.length === 0
          ? 0
          : Math.max(
              ...selected.map((s) =>
                cosineSimilarity(candidate.vector, s.vector)
              )
            );

      const mmrScore =
        lambda * candidate.relevanceScore - (1 - lambda) * maxSim;

      if (mmrScore > bestScore) {
        bestScore = mmrScore;
        bestIdx = i;
      }
    }

    selected.push(remaining[bestIdx]!);
    remaining.splice(bestIdx, 1);
  }

  return selected;
}

// =============================================================================
// Feature text
// =============================================================================

/**
 * Builds the feature text string used for embedding from an entity's features.
 * Concatenates all feature values as space-separated tokens.
 */
export function buildFeatureText(entity: Entity): string {
  return Object.entries(entity.features)
    .flatMap(([, value]) => {
      if (Array.isArray(value)) return value.map(String);
      if (value == null) return [];
      return [String(value)];
    })
    .join(" ");
}
