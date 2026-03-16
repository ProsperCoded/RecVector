// =============================================================================
// RecVector Core Engine - createRecEngine()
// =============================================================================

import type {
  RecEngineClient,
  StorageAdapter,
  VectorDbClient,
  EmbeddingModel,
  LogInteractionParams,
  RecommendParams,
  Recommendation,
  UpsertEntityParams,
  SyncEntitiesParams,
  BootstrapProfilesParams,
  EntityStats,
} from "../types.js";
import { DbAdapterError } from "../types.js";
import type { RecVectorSchema } from "../schema/schema.js";
import {
  buildFeatureText,
  computeWeightedEmbedding,
  incrementalProfileUpdate,
  perturbVector,
  mmrRerank,
} from "./profile.js";
import { scoreResults, rankAndSlice } from "./scoring.js";

// How many interactions to look back when computing a user profile
const MAX_INTERACTION_HISTORY = 100;

// Minimal interface for the raw Knex-like DB used in pagination queries
interface RawDb {
  raw(
    sql: string,
    bindings?: unknown[]
  ): Promise<{ rows: Record<string, unknown>[] }>;
  (table: string): {
    count(col: string): Promise<Array<Record<string, unknown>>>;
    select(col: string): {
      orderBy(col: string): {
        limit(n: number): {
          offset(n: number): Promise<Record<string, unknown>[]>;
        };
      };
    };
    whereNotNull(col: string): {
      select(col: string): Promise<Record<string, unknown>[]>;
    };
    distinct(col: string): {
      select(col: string): Promise<Record<string, unknown>[]>;
    };
  };
}

export class RecEngine implements RecEngineClient {
  constructor(
    private readonly storage: StorageAdapter,
    private readonly vectorDb: VectorDbClient,
    private readonly embedding: EmbeddingModel,
    private readonly schema: RecVectorSchema,
    private readonly rawDb?: unknown
  ) {}

  /**
   * Stub - the real destroy() is attached by createRecEngine() after construction
   * so it can close the Knex pool it created internally.
   * Calling this directly is a no-op; use the instance returned by createRecEngine().
   */
  async destroy(): Promise<void> {}

  // ---------------------------------------------------------------------------
  // logInteraction
  // ---------------------------------------------------------------------------

  async logInteraction(params: LogInteractionParams): Promise<void> {
    const { userId, entityId, type } = params;
    const strategy = this.profileUpdateStrategy();

    if (strategy === "incremental") {
      // Incremental: apply a cheap nudge immediately on every interaction,
      // fire-and-forget. No history read, no vector DB batch fetch.
      this.applyIncrementalUpdate(userId, entityId, type).catch(() => {});
    } else {
      // full_recompute: increment counter, trigger full rebuild at threshold.
      const count = await this.storage.incrementInteractionCounter(
        userId,
        type
      );
      const threshold = this.batchThreshold(type);
      if (count >= threshold) {
        this.updateUserProfile(userId).catch(() => {});
      }
    }
  }

  // ---------------------------------------------------------------------------
  // recommend
  // ---------------------------------------------------------------------------

  async recommend(params: RecommendParams): Promise<Recommendation[]> {
    const { userId, topK, filters, lambda = 1.0, exploration = 0 } = params;
    const namespace = filters?.namespace as string | undefined;

    // 1. Load pre-computed profile embedding (single row read)
    const profile = await this.storage.fetchUserProfile(userId);

    let vectorResults: Awaited<ReturnType<VectorDbClient["query"]>>;

    // Build exclusion filter once - passed into the vector DB so HNSW skips
    // excluded entities during the search rather than filtering in app code after.
    const excludeIds = filters?.excludeEntityIds ?? [];
    const vectorFilter: Record<string, unknown> | undefined =
      excludeIds.length > 0 ? { entityId: { $nin: excludeIds } } : undefined;

    // Fetch a larger candidate pool when MMR is active so the re-ranker has
    // enough diversity to work with. Formula: max(topK * 3, topK + 20), capped
    // at 200 to avoid scanning the whole catalogue.
    const useMmr = lambda < 1.0;
    const candidateK = useMmr
      ? Math.min(200, Math.max(topK * 3, topK + 20))
      : topK;

    if (profile && profile.embedding.length > 0) {
      // 2a. Happy path: vector similarity query with exclusions pushed into HNSW.
      // Apply perturbation to the query vector if exploration > 0 - this adds a
      // small random shift so result ranking varies slightly between calls without
      // leaving the user's interest neighbourhood.
      const queryVector =
        exploration > 0
          ? perturbVector(profile.embedding, exploration)
          : profile.embedding;

      const queryArgs: Parameters<VectorDbClient["query"]>[0] = {
        vector: queryVector,
        topK: candidateK,
        ...(namespace !== undefined && { namespace }),
        ...(vectorFilter !== undefined && { filter: vectorFilter }),
      };
      vectorResults = await this.vectorDb.query(queryArgs);
    } else {
      // 2b. Cold-start: no profile yet - fall through to popularity-only scoring
      vectorResults = [];
    }

    // 3. Load popularity stats for scored entities (batch, fire in parallel)
    const statsMap = new Map<string, EntityStats>();
    if (vectorResults.length > 0) {
      await Promise.all(
        vectorResults.map(async (r) => {
          const stats = await this.storage.fetchEntityStats(r.id);
          if (stats) statsMap.set(r.id, stats);
        })
      );
    }

    // 4. Score: α × similarity + β × log(1 + popularity)
    const ranking = this.schema.ranking ?? {};
    const scored = scoreResults(vectorResults, statsMap, ranking);

    // 5. MMR re-ranking - if lambda < 1.0, fetch candidate vectors from the
    //    vector DB and run greedy MMR to balance relevance with diversity.
    if (useMmr && scored.length > 0) {
      const candidateIds = scored.map((r) => r.entityId);
      const fetched = await this.vectorDb.fetchByIds({
        ids: candidateIds,
        ...(namespace !== undefined && { namespace }),
      });
      const vectorMap = new Map(fetched.map((f) => [f.id, f.vector]));

      const mmrCandidates = scored.flatMap((r) => {
        const vector = vectorMap.get(r.entityId);
        if (!vector || vector.length === 0) return [];
        return [{ id: r.entityId, relevanceScore: r.score, vector }];
      });

      const reranked = mmrRerank(mmrCandidates, topK, lambda);
      return reranked.map((r) => ({ entityId: r.id, score: r.relevanceScore }));
    }

    // 6. No MMR - sort by score and take top K
    return rankAndSlice(scored, topK);
  }

  // ---------------------------------------------------------------------------
  // upsertEntity
  // ---------------------------------------------------------------------------

  async upsertEntity(params: UpsertEntityParams): Promise<void> {
    const { entityId, features } = params;

    // Build feature text for embedding
    const entity = { entityId, features };
    const text = buildFeatureText(entity);

    // Generate embedding
    const vector = await this.embedding.embed(text);

    // Upsert into vector DB
    await this.vectorDb.upsertVectors({
      ids: [entityId],
      vectors: [vector],
      metadata: [{ entityId }],
    });
  }

  // ---------------------------------------------------------------------------
  // syncEntities
  // ---------------------------------------------------------------------------

  async syncEntities(params?: SyncEntitiesParams): Promise<void> {
    if (!this.rawDb) {
      throw new DbAdapterError(
        "syncEntities requires a rawDb (Knex instance). Pass rawDb to createRecEngine()."
      );
    }

    const db = this.rawDb as RawDb;
    const batchSize = params?.batchSize ?? 100;
    const concurrency = params?.concurrency ?? 5;
    const force = params?.force ?? false;
    const onProgress = params?.onProgress;

    const { table, id_column } = this.schema.connections.entity;

    // COUNT(*) to compute total for progress reporting
    const countRows = await db(table).count(`${id_column} as count`);
    const total = Number(countRows[0]!["count"]) || 0;
    if (total === 0) return;

    let processed = 0;
    let offset = 0;

    while (offset < total) {
      const pageOffsets: number[] = [];
      for (let i = 0; i < concurrency && offset + i * batchSize < total; i++) {
        pageOffsets.push(offset + i * batchSize);
      }

      const pageCounts = await Promise.all(
        pageOffsets.map((pageOffset) =>
          this.syncEntityPage(
            db,
            table,
            id_column,
            batchSize,
            pageOffset,
            force
          ).catch((err: unknown) => {
            const msg = err instanceof Error ? err.message : String(err);
            console.error(
              `[RecVector] syncEntities: page at offset ${pageOffset} failed — ${msg}`
            );
            return 0;
          })
        )
      );

      const batchEmbedded = pageCounts.reduce((a, b) => a + b, 0);
      processed += batchEmbedded;
      offset += concurrency * batchSize;

      // Progress reflects rows scanned (offset), not just rows embedded,
      // so it advances even when all entities are already in the vector DB.
      onProgress?.(Math.min(offset, total), total);

      if (pageOffsets.length < concurrency) break; // last batch
    }
  }

  /** Returns the number of entities actually embedded (for progress tracking). */
  private async syncEntityPage(
    db: RawDb,
    table: string,
    idColumn: string,
    batchSize: number,
    offset: number,
    force: boolean
  ): Promise<number> {
    const rows = await db(table)
      .select(idColumn)
      .orderBy(idColumn)
      .limit(batchSize)
      .offset(offset);

    if (rows.length === 0) return 0;

    const pageIds = rows.map((r) => String(r[idColumn]));
    let toEmbed = pageIds;

    if (!force) {
      const existing = await this.vectorDb.fetchByIds({ ids: pageIds });
      const existingSet = new Set(existing.map((e) => e.id));
      toEmbed = pageIds.filter((id) => !existingSet.has(id));
      if (toEmbed.length === 0) {
        console.log(
          `[RecVector] syncEntities: offset ${offset} — all ${pageIds.length} already in vector DB, skipping`
        );
        return 0;
      }
      console.log(
        `[RecVector] syncEntities: offset ${offset} — ${toEmbed.length}/${pageIds.length} need embedding`
      );
    }

    if (toEmbed.length === 0) return 0;

    const entities = await this.storage.fetchEntitiesBatch(toEmbed);
    if (entities.length === 0) {
      console.log(
        `[RecVector] syncEntities: offset ${offset} — fetchEntitiesBatch returned 0 for ${toEmbed.length} IDs`
      );
      return 0;
    }
    console.log(
      `[RecVector] syncEntities: offset ${offset} — embedding ${entities.length} entities`
    );

    const texts = entities.map((e) => buildFeatureText(e));
    const vectors = await this.embedding.embedBatch(texts);

    await this.vectorDb.upsertVectors({
      ids: entities.map((e) => e.entityId),
      vectors,
      metadata: entities.map((e) => ({ entityId: e.entityId })),
    });

    return entities.length;
  }

  // ---------------------------------------------------------------------------
  // bootstrapProfiles
  // ---------------------------------------------------------------------------

  async bootstrapProfiles(params?: BootstrapProfilesParams): Promise<void> {
    if (!this.rawDb) {
      throw new DbAdapterError(
        "bootstrapProfiles requires a rawDb (Knex instance). Pass rawDb to createRecEngine()."
      );
    }

    const db = this.rawDb as RawDb;
    const concurrency = params?.concurrency ?? 5;
    const force = params?.force ?? false;
    const onProgress = params?.onProgress;

    // 1. Collect distinct user IDs from all interaction tables
    const userIdSet = new Set<string>();
    for (const interaction of this.schema.connections.interactions) {
      const rows = await db(interaction.table)
        .distinct(interaction.user_fk)
        .select(interaction.user_fk);
      for (const row of rows) {
        const id = String(row[interaction.user_fk]);
        if (id) userIdSet.add(id);
      }
    }

    let userIds = Array.from(userIdSet);

    // 2. If not force, filter out users who already have a profile with an embedding
    if (!force) {
      const profileRows = await db("rec_user_profiles")
        .whereNotNull("embedding")
        .select("user_id");
      const profiledSet = new Set(profileRows.map((r) => String(r["user_id"])));
      userIds = userIds.filter((id) => !profiledSet.has(id));
    }

    const total = userIds.length;
    if (total === 0) return;

    let processed = 0;

    // 3. Process in chunks of `concurrency`
    for (let i = 0; i < total; i += concurrency) {
      const chunk = userIds.slice(i, i + concurrency);
      await Promise.all(
        chunk.map((userId) =>
          this.updateUserProfile(userId).catch((err: unknown) => {
            const msg = err instanceof Error ? err.message : String(err);
            console.error(
              `[RecVector] bootstrapProfiles: failed to build profile for user ${userId} — ${msg}`
            );
          })
        )
      );
      processed += chunk.length;
      onProgress?.(processed, total);
    }
  }

  // ---------------------------------------------------------------------------
  // updateUserProfile
  // ---------------------------------------------------------------------------

  async updateUserProfile(userId: string): Promise<void> {
    // 1. Fetch recent interactions (capped to avoid unbounded history reads)
    const timeFallbackHours = this.schema.aggregation?.time_fallback_hours;
    const since = timeFallbackHours
      ? new Date(Date.now() - timeFallbackHours * 60 * 60 * 1000)
      : undefined;

    const allInteractions = await this.storage.fetchUserInteractions(
      userId,
      since
    );

    // Cap to the most recent MAX_INTERACTION_HISTORY interactions
    const interactions = allInteractions
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, MAX_INTERACTION_HISTORY);

    if (interactions.length === 0) return;

    // 2. Build a map of interaction name → base_weight from schema
    const weightMap = new Map<string, number>(
      this.schema.connections.interactions.map((i) => [i.name, i.base_weight])
    );

    // 3. Fetch the stored vectors from the vector DB by ID.
    //    This reuses the exact vectors already in the vector DB - the same ones
    //    used at query time - so the profile embedding lives in the same coordinate
    //    space. Re-embedding from SQL features would produce subtly different values
    //    (API non-determinism) and waste embedding API quota.
    const entityIds = [...new Set(interactions.map((i) => i.entityId))];
    const fetched = await this.vectorDb.fetchByIds({ ids: entityIds });
    const entityEmbeddings = new Map<string, number[]>(
      fetched.filter((r) => r.vector.length > 0).map((r) => [r.id, r.vector])
    );

    // 4. Build weighted inputs
    const weightedInputs = interactions.flatMap((interaction) => {
      const embedding = entityEmbeddings.get(interaction.entityId);
      if (!embedding) return [];
      const baseWeight = weightMap.get(interaction.type) ?? 0.5;
      return [{ interaction, embedding, baseWeight }];
    });

    // 5. Compute weighted average embedding
    const ranking = this.schema.ranking ?? {};
    const newEmbedding = computeWeightedEmbedding(weightedInputs, ranking);
    if (!newEmbedding) return;

    // 6. Upsert updated profile
    await this.storage.upsertUserProfile({
      userId,
      embedding: newEmbedding,
      lastUpdated: new Date(),
      version: this.schema.version,
      interactionCountSinceUpdate: 0,
    });
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private profileUpdateStrategy(): "full_recompute" | "incremental" {
    return this.schema.aggregation?.profile_update_strategy ?? "full_recompute";
  }

  private batchThreshold(interactionType: string): number {
    const thresholds = this.schema.aggregation?.batch_thresholds ?? {};
    return thresholds[interactionType] ?? thresholds["*"] ?? 10;
  }

  /**
   * Incremental strategy: fetch the single stored entity vector from the vector
   * DB, then nudge the existing profile vector toward it using a weighted moving
   * average. O(D) - no history read, no embedding API calls, no batch fetch.
   *
   * Time decay is NOT applied here. Schedule periodic calls to updateUserProfile
   * (full_recompute) - e.g. nightly via a cron job - to re-apply decay.
   */
  private async applyIncrementalUpdate(
    userId: string,
    entityId: string,
    interactionType: string
  ): Promise<void> {
    // Fetch entity vector from vector DB
    const fetched = await this.vectorDb.fetchByIds({ ids: [entityId] });
    const entityVector = fetched[0]?.vector;
    if (!entityVector || entityVector.length === 0) return; // entity not yet synced

    // Fetch existing profile (if any)
    const existing = await this.storage.fetchUserProfile(userId);

    const weightMap = new Map<string, number>(
      this.schema.connections.interactions.map((i) => [i.name, i.base_weight])
    );
    const newWeight = weightMap.get(interactionType) ?? 0.5;
    const existingWeight = existing?.accumulatedWeight ?? 1.0;

    const { vector, weight } = incrementalProfileUpdate({
      existingProfile: existing?.embedding ?? null,
      existingWeight,
      newEntityVector: entityVector,
      newWeight,
    });

    await this.storage.upsertUserProfile({
      userId,
      embedding: vector,
      lastUpdated: new Date(),
      version: this.schema.version,
      interactionCountSinceUpdate:
        (existing?.interactionCountSinceUpdate ?? 0) + 1,
      accumulatedWeight: weight,
    });
  }
}
