import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { RecEngine } from "./engine.js";
import type {
  StorageAdapter,
  VectorDbClient,
  EmbeddingModel,
  Interaction,
  UserProfile,
} from "../types.js";
import type { RecVectorSchema } from "../schema/schema.js";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const testSchema: RecVectorSchema = {
  version: "1.0",
  connections: {
    user: { table: "users", id_column: "id" },
    entity: { table: "videos", id_column: "id" },
    interactions: [
      {
        name: "view",
        table: "video_views",
        user_fk: "user_id",
        entity_fk: "video_id",
        timestamp_column: "created_at",
        base_weight: 0.3,
      },
      {
        name: "like",
        table: "video_likes",
        user_fk: "user_id",
        entity_fk: "video_id",
        timestamp_column: "created_at",
        base_weight: 1.0,
      },
    ],
  },
  aggregation: {
    batch_thresholds: { like: 1, view: 5 },
    time_fallback_hours: 24,
  },
  ranking: {
    similarity_weight: 0.8,
    popularity_weight: 0.2,
    time_decay_factor: 0.95,
  },
};

// ---------------------------------------------------------------------------
// Mock builders
// ---------------------------------------------------------------------------

function makeStorage(overrides: Partial<StorageAdapter> = {}): StorageAdapter {
  return {
    fetchUserInteractions: mock.fn(async () => [] as Interaction[]),
    fetchEntityById: mock.fn(async () => null),
    fetchEntitiesBatch: mock.fn(async () => []),
    fetchEntityStats: mock.fn(async () => null),
    upsertUserProfile: mock.fn(async () => {}),
    fetchUserProfile: mock.fn(async () => null),
    incrementInteractionCounter: mock.fn(async () => 1),
    ...overrides,
  };
}

function makeVectorDb(overrides: Partial<VectorDbClient> = {}): VectorDbClient {
  return {
    upsertVectors: mock.fn(async () => {}),
    query: mock.fn(async () => []),
    fetchByIds: mock.fn(async () => []),
    delete: mock.fn(async () => {}),
    deleteAll: mock.fn(async () => {}),
    ...overrides,
  };
}

function makeEmbedding(vector: number[] = [0.1, 0.2, 0.3]): EmbeddingModel {
  return {
    embed: mock.fn(async () => vector),
    embedBatch: mock.fn(async (texts: string[]) => texts.map(() => vector)),
  };
}

// ---------------------------------------------------------------------------
// logInteraction
// ---------------------------------------------------------------------------

describe("RecEngine.logInteraction", () => {
  it("calls incrementInteractionCounter with correct args", async () => {
    const storage = makeStorage();
    const engine = new RecEngine(
      storage,
      makeVectorDb(),
      makeEmbedding(),
      testSchema
    );

    await engine.logInteraction({ userId: "u1", entityId: "e1", type: "view" });

    const calls = (
      storage.incrementInteractionCounter as unknown as ReturnType<
        typeof mock.fn
      >
    ).mock.calls;
    assert.equal(calls.length, 1);
    assert.equal(calls[0]!.arguments[0], "u1");
    assert.equal(calls[0]!.arguments[1], "view");
  });

  it("does not block if updateUserProfile fires (fire-and-forget)", async () => {
    // count >= threshold(like=1) → updateUserProfile triggered
    const storage = makeStorage({
      incrementInteractionCounter: mock.fn(async () => 1),
      // fetchUserInteractions returns empty → updateUserProfile returns early
      fetchUserInteractions: mock.fn(async () => [] as Interaction[]),
    });
    const engine = new RecEngine(
      storage,
      makeVectorDb(),
      makeEmbedding(),
      testSchema
    );

    // Should resolve without error even though updateUserProfile fires
    await assert.doesNotReject(() =>
      engine.logInteraction({ userId: "u1", entityId: "e1", type: "like" })
    );
  });
});

// ---------------------------------------------------------------------------
// recommend - cold start
// ---------------------------------------------------------------------------

describe("RecEngine.recommend - cold start", () => {
  it("returns empty array when no profile and no vector results", async () => {
    const storage = makeStorage({
      fetchUserProfile: mock.fn(async () => null),
    });
    const engine = new RecEngine(
      storage,
      makeVectorDb(),
      makeEmbedding(),
      testSchema
    );

    const result = await engine.recommend({ userId: "u1", topK: 5 });
    assert.deepEqual(result, []);
  });
});

// ---------------------------------------------------------------------------
// recommend - with profile
// ---------------------------------------------------------------------------

describe("RecEngine.recommend - with profile", () => {
  it("queries vector DB with profile embedding and returns scored results", async () => {
    const profile: UserProfile = {
      userId: "u1",
      embedding: [0.5, 0.5, 0.5],
      lastUpdated: new Date(),
      version: "1.0",
      interactionCountSinceUpdate: 0,
    };

    const vectorResults = [
      { id: "e1", score: 0.9 },
      { id: "e2", score: 0.7 },
    ];

    const storage = makeStorage({
      fetchUserProfile: mock.fn(async () => profile),
      fetchEntityStats: mock.fn(async () => null),
    });

    const vectorDb = makeVectorDb({
      query: mock.fn(async () => vectorResults),
    });

    const engine = new RecEngine(
      storage,
      vectorDb,
      makeEmbedding(),
      testSchema
    );
    const result = await engine.recommend({ userId: "u1", topK: 2 });

    assert.equal(result.length, 2);
    // e1 should rank first (higher similarity)
    assert.equal(result[0]!.entityId, "e1");
  });

  it("passes excludeEntityIds as $nin filter into vectorDb.query", async () => {
    const profile: UserProfile = {
      userId: "u1",
      embedding: [0.5, 0.5],
      lastUpdated: new Date(),
      version: "1.0",
      interactionCountSinceUpdate: 0,
    };

    const storage = makeStorage({
      fetchUserProfile: mock.fn(async () => profile),
      fetchEntityStats: mock.fn(async () => null),
    });

    const queryMock = mock.fn(async () => [{ id: "e2", score: 0.8 }]);
    const engine = new RecEngine(
      storage,
      makeVectorDb({ query: queryMock }),
      makeEmbedding(),
      testSchema
    );

    await engine.recommend({
      userId: "u1",
      topK: 5,
      filters: { excludeEntityIds: ["e1"] },
    });

    const queryArgs = (
      queryMock.mock.calls[0]!.arguments as unknown as Parameters<
        VectorDbClient["query"]
      >
    )[0];
    // Exclusion filter is pushed into the vector DB, not done in app code
    assert.deepEqual(queryArgs.filter, { entityId: { $nin: ["e1"] } });
  });

  it("does not send a filter when excludeEntityIds is empty", async () => {
    const profile: UserProfile = {
      userId: "u1",
      embedding: [0.5, 0.5],
      lastUpdated: new Date(),
      version: "1.0",
      interactionCountSinceUpdate: 0,
    };

    const storage = makeStorage({
      fetchUserProfile: mock.fn(async () => profile),
      fetchEntityStats: mock.fn(async () => null),
    });

    const queryMock = mock.fn(async () => []);
    const engine = new RecEngine(
      storage,
      makeVectorDb({ query: queryMock }),
      makeEmbedding(),
      testSchema
    );

    await engine.recommend({ userId: "u1", topK: 5 });

    const queryArgs = (
      queryMock.mock.calls[0]!.arguments as unknown as Parameters<
        VectorDbClient["query"]
      >
    )[0];
    assert.equal(queryArgs.filter, undefined);
  });
});

// ---------------------------------------------------------------------------
// upsertEntity
// ---------------------------------------------------------------------------

describe("RecEngine.upsertEntity", () => {
  it("embeds feature text and upserts to vector DB", async () => {
    const vectorDb = makeVectorDb();
    const embedding = makeEmbedding([0.1, 0.2]);
    const engine = new RecEngine(
      makeStorage(),
      vectorDb,
      embedding,
      testSchema
    );

    await engine.upsertEntity({
      entityId: "e1",
      features: { genre: "sci-fi" },
    });

    const embedCalls = (
      embedding.embed as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    assert.equal(embedCalls.length, 1);
    assert.ok((embedCalls[0]!.arguments[0] as string).includes("sci-fi"));

    const upsertCalls = (
      vectorDb.upsertVectors as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    assert.equal(upsertCalls.length, 1);
    const upsertArgs = upsertCalls[0]!.arguments[0] as {
      ids: string[];
      vectors: number[][];
    };
    assert.deepEqual(upsertArgs.ids, ["e1"]);
    assert.deepEqual(upsertArgs.vectors[0], [0.1, 0.2]);
  });
});

// ---------------------------------------------------------------------------
// logInteraction - incremental strategy
// ---------------------------------------------------------------------------

const incrementalSchema: RecVectorSchema = {
  ...testSchema,
  aggregation: {
    ...testSchema.aggregation,
    profile_update_strategy: "incremental",
  },
};

describe("RecEngine.logInteraction - incremental strategy", () => {
  it("immediately nudges the profile on each interaction without threshold", async () => {
    const storedVector = [0.8, 0.2];
    const vectorDb = makeVectorDb({
      fetchByIds: mock.fn(async () => [{ id: "e1", vector: storedVector }]),
    });
    const storage = makeStorage();
    const engine = new RecEngine(
      storage,
      vectorDb,
      makeEmbedding(),
      incrementalSchema
    );

    await engine.logInteraction({ userId: "u1", entityId: "e1", type: "like" });

    // Give fire-and-forget a tick to settle
    await new Promise((r) => setTimeout(r, 10));

    const upsertCalls = (
      storage.upsertUserProfile as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    assert.equal(upsertCalls.length, 1);
    const profile = upsertCalls[0]!.arguments[0] as UserProfile;
    assert.deepEqual(profile.embedding, storedVector); // no prior profile → entity vector as-is
    assert.ok(typeof profile.accumulatedWeight === "number");
  });

  it("does not call incrementInteractionCounter in incremental mode", async () => {
    const vectorDb = makeVectorDb({
      fetchByIds: mock.fn(async () => [{ id: "e1", vector: [0.5, 0.5] }]),
    });
    const storage = makeStorage();
    const engine = new RecEngine(
      storage,
      vectorDb,
      makeEmbedding(),
      incrementalSchema
    );

    await engine.logInteraction({ userId: "u1", entityId: "e1", type: "view" });
    await new Promise((r) => setTimeout(r, 10));

    const counterCalls = (
      storage.incrementInteractionCounter as unknown as ReturnType<
        typeof mock.fn
      >
    ).mock.calls;
    assert.equal(counterCalls.length, 0);
  });

  it("blends existing profile with new entity vector", async () => {
    const existingProfile: UserProfile = {
      userId: "u1",
      embedding: [1.0, 0.0],
      lastUpdated: new Date(),
      version: "1.0",
      interactionCountSinceUpdate: 1,
      accumulatedWeight: 1.0, // weight of 1 prior interaction
    };

    const vectorDb = makeVectorDb({
      fetchByIds: mock.fn(async () => [{ id: "e2", vector: [0.0, 1.0] }]),
    });
    const storage = makeStorage({
      fetchUserProfile: mock.fn(async () => existingProfile),
    });
    const engine = new RecEngine(
      storage,
      vectorDb,
      makeEmbedding(),
      incrementalSchema
    );

    await engine.logInteraction({ userId: "u1", entityId: "e2", type: "view" });
    await new Promise((r) => setTimeout(r, 10));

    const upsertCalls = (
      storage.upsertUserProfile as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    const profile = upsertCalls[0]!.arguments[0] as UserProfile;
    // existing weight=1.0, new weight=0.3 (view base_weight) → blend
    const total = 1.0 + 0.3;
    assert.ok(Math.abs(profile.embedding[0]! - 1.0 / total) < 1e-6);
    assert.ok(Math.abs(profile.embedding[1]! - 0.3 / total) < 1e-6);
  });
});

// ---------------------------------------------------------------------------
// updateUserProfile
// ---------------------------------------------------------------------------

describe("RecEngine.updateUserProfile", () => {
  it("returns early when no interactions", async () => {
    const storage = makeStorage({
      fetchUserInteractions: mock.fn(async () => []),
    });
    const engine = new RecEngine(
      storage,
      makeVectorDb(),
      makeEmbedding(),
      testSchema
    );

    await engine.updateUserProfile("u1");

    const upsertCalls = (
      storage.upsertUserProfile as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    assert.equal(upsertCalls.length, 0);
  });

  it("fetches stored vectors by id and upserts profile", async () => {
    const interactions: Interaction[] = [
      { entityId: "e1", type: "like", timestamp: new Date() },
    ];

    const storage = makeStorage({
      fetchUserInteractions: mock.fn(async () => interactions),
    });

    // fetchByIds returns the stored vector - no re-embedding needed
    const storedVector = [0.5, 0.5, 0.5];
    const vectorDb = makeVectorDb({
      fetchByIds: mock.fn(async () => [{ id: "e1", vector: storedVector }]),
    });

    const engine = new RecEngine(
      storage,
      vectorDb,
      makeEmbedding(),
      testSchema
    );

    await engine.updateUserProfile("u1");

    const upsertCalls = (
      storage.upsertUserProfile as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    assert.equal(upsertCalls.length, 1);
    const profile = upsertCalls[0]!.arguments[0] as UserProfile;
    assert.equal(profile.userId, "u1");
    assert.equal(profile.interactionCountSinceUpdate, 0);
    // Profile embedding should be derived from the stored vector, not re-embedded
    assert.deepEqual(profile.embedding, storedVector);
  });

  it("skips entities whose vector is missing from the vector DB", async () => {
    const interactions: Interaction[] = [
      { entityId: "e1", type: "like", timestamp: new Date() },
      { entityId: "e2", type: "view", timestamp: new Date() },
    ];

    const storage = makeStorage({
      fetchUserInteractions: mock.fn(async () => interactions),
    });

    // Only e1 has a stored vector; e2 was never upserted
    const vectorDb = makeVectorDb({
      fetchByIds: mock.fn(async () => [{ id: "e1", vector: [1.0, 0.0] }]),
    });

    const engine = new RecEngine(
      storage,
      vectorDb,
      makeEmbedding(),
      testSchema
    );
    await engine.updateUserProfile("u1");

    // Profile is still computed from e1 alone
    const upsertCalls = (
      storage.upsertUserProfile as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    assert.equal(upsertCalls.length, 1);
  });
});

// ---------------------------------------------------------------------------
// Helpers for rawDb mocking
// ---------------------------------------------------------------------------

/**
 * Build a chainable Knex-like query builder mock that resolves to `rows`.
 * Supports: .count(), .select().orderBy().limit().offset(), .distinct().select(),
 * .whereNotNull().select()
 */
function makeQueryBuilder(rows: Record<string, unknown>[]) {
  const chain: Record<string, unknown> = {};
  const resolve = async () => rows;
  chain["count"] = () => resolve;
  chain["select"] = () => ({
    orderBy: () => ({
      limit: () => ({
        offset: resolve,
      }),
    }),
    // for .distinct().select() - returns resolved rows
    then: resolve,
  });
  chain["distinct"] = () => ({ select: resolve });
  chain["whereNotNull"] = () => ({ select: resolve });
  return chain;
}

/**
 * Minimal rawDb factory. `tableMap` maps table names to row arrays.
 */
function makeRawDb(
  tableMap: Record<string, Record<string, unknown>[]>
): unknown {
  const db = (table: string) => {
    const rows = tableMap[table] ?? [];
    return {
      count: async (_col: string) => [{ count: String(rows.length) }],
      select: (col: string) => ({
        orderBy: (_orderCol: string) => ({
          limit: (n: number) => ({
            offset: async (off: number) =>
              rows.slice(off, off + n).map((r) => ({ [col]: r[col] })),
          }),
        }),
      }),
      distinct: (col: string) => ({
        select: async (_col2: string) => rows.map((r) => ({ [col]: r[col] })),
      }),
      whereNotNull: (_col: string) => ({
        select: async (_col2: string) => rows,
      }),
    };
  };
  return db;
}

// ---------------------------------------------------------------------------
// syncEntities
// ---------------------------------------------------------------------------

describe("RecEngine.syncEntities", () => {
  it("throws DbAdapterError when rawDb not provided", async () => {
    const engine = new RecEngine(
      makeStorage(),
      makeVectorDb(),
      makeEmbedding(),
      testSchema
    );
    await assert.rejects(
      () => engine.syncEntities(),
      (err: Error) => err.constructor.name === "DbAdapterError"
    );
  });

  it("paginates and calls upsertVectors for all entities", async () => {
    const entities = [
      { id: "e1", title: "A" },
      { id: "e2", title: "B" },
      { id: "e3", title: "C" },
    ];
    const rawDb = makeRawDb({ videos: entities.map((e) => ({ id: e.id })) });

    const storage = makeStorage({
      fetchEntitiesBatch: mock.fn(async (ids: string[]) =>
        ids.map((id) => ({
          entityId: id,
          features: { title: entities.find((e) => e.id === id)?.title ?? "" },
        }))
      ),
    });
    const vectorDb = makeVectorDb({
      fetchByIds: mock.fn(async () => []), // none pre-existing
    });
    const embedding = makeEmbedding([0.1, 0.2]);
    const engine = new RecEngine(
      storage,
      vectorDb,
      embedding,
      testSchema,
      rawDb
    );

    await engine.syncEntities({ batchSize: 2 });

    const upsertCalls = (
      vectorDb.upsertVectors as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    assert.ok(upsertCalls.length >= 1);
    const allUpsertedIds = upsertCalls.flatMap(
      (c) => (c.arguments[0] as { ids: string[] }).ids
    );
    assert.deepEqual(allUpsertedIds.sort(), ["e1", "e2", "e3"]);
  });

  it("skips IDs already in vector DB when force=false", async () => {
    const rawDb = makeRawDb({ videos: [{ id: "e1" }, { id: "e2" }] });

    const vectorDb = makeVectorDb({
      fetchByIds: mock.fn(async () => [{ id: "e1", vector: [0.1] }]), // e1 already present
    });
    const storage = makeStorage({
      fetchEntitiesBatch: mock.fn(async (ids: string[]) =>
        ids.map((id) => ({ entityId: id, features: {} }))
      ),
    });
    const engine = new RecEngine(
      storage,
      vectorDb,
      makeEmbedding(),
      testSchema,
      rawDb
    );

    await engine.syncEntities({ batchSize: 10, force: false });

    const upsertCalls = (
      vectorDb.upsertVectors as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    const allUpsertedIds = upsertCalls.flatMap(
      (c) => (c.arguments[0] as { ids: string[] }).ids
    );
    assert.ok(!allUpsertedIds.includes("e1"), "e1 should be skipped");
    assert.ok(allUpsertedIds.includes("e2"), "e2 should be processed");
  });

  it("re-processes all when force=true", async () => {
    const rawDb = makeRawDb({ videos: [{ id: "e1" }, { id: "e2" }] });

    const vectorDb = makeVectorDb({
      fetchByIds: mock.fn(async () => [{ id: "e1", vector: [0.1] }]),
    });
    const storage = makeStorage({
      fetchEntitiesBatch: mock.fn(async (ids: string[]) =>
        ids.map((id) => ({ entityId: id, features: {} }))
      ),
    });
    const engine = new RecEngine(
      storage,
      vectorDb,
      makeEmbedding(),
      testSchema,
      rawDb
    );

    await engine.syncEntities({ batchSize: 10, force: true });

    const upsertCalls = (
      vectorDb.upsertVectors as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    const allUpsertedIds = upsertCalls.flatMap(
      (c) => (c.arguments[0] as { ids: string[] }).ids
    );
    assert.deepEqual(allUpsertedIds.sort(), ["e1", "e2"]);
  });

  it("calls onProgress with monotonic counts", async () => {
    const rawDb = makeRawDb({
      videos: [{ id: "e1" }, { id: "e2" }, { id: "e3" }],
    });
    const storage = makeStorage({
      fetchEntitiesBatch: mock.fn(async (ids: string[]) =>
        ids.map((id) => ({ entityId: id, features: {} }))
      ),
    });
    const vectorDb = makeVectorDb({ fetchByIds: mock.fn(async () => []) });

    const progressCalls: [number, number][] = [];
    const engine = new RecEngine(
      storage,
      vectorDb,
      makeEmbedding(),
      testSchema,
      rawDb
    );

    await engine.syncEntities({
      batchSize: 2,
      concurrency: 1,
      force: true,
      onProgress: (done, total) => {
        progressCalls.push([done, total]);
      },
    });

    assert.ok(progressCalls.length >= 1);
    for (const [done, total] of progressCalls) {
      assert.equal(total, 3);
      assert.ok(done > 0 && done <= total);
    }
  });
});

// ---------------------------------------------------------------------------
// bootstrapProfiles
// ---------------------------------------------------------------------------

describe("RecEngine.bootstrapProfiles", () => {
  it("throws DbAdapterError when rawDb not provided", async () => {
    const engine = new RecEngine(
      makeStorage(),
      makeVectorDb(),
      makeEmbedding(),
      testSchema
    );
    await assert.rejects(
      () => engine.bootstrapProfiles(),
      (err: Error) => err.constructor.name === "DbAdapterError"
    );
  });

  it("collects distinct user IDs from all interaction tables", async () => {
    const rawDb = makeRawDb({
      video_views: [{ user_id: "u1" }, { user_id: "u2" }],
      video_likes: [{ user_id: "u2" }, { user_id: "u3" }],
      rec_user_profiles: [],
    });
    const storage = makeStorage({
      fetchUserInteractions: mock.fn(async () => []),
    });
    const engine = new RecEngine(
      storage,
      makeVectorDb(),
      makeEmbedding(),
      testSchema,
      rawDb
    );

    await engine.bootstrapProfiles({ force: true });

    const upsertCalls = (
      storage.upsertUserProfile as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    // updateUserProfile returns early for empty interactions, but we can verify
    // the call to fetchUserInteractions was made for each unique user
    const fetchCalls = (
      storage.fetchUserInteractions as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    const calledUserIds = fetchCalls.map((c) => c.arguments[0] as string);
    assert.deepEqual(calledUserIds.sort(), ["u1", "u2", "u3"]);
    void upsertCalls;
  });

  it("skips users with existing profiles when force=false", async () => {
    const rawDb = makeRawDb({
      video_views: [{ user_id: "u1" }, { user_id: "u2" }],
      video_likes: [],
      rec_user_profiles: [{ user_id: "u1", embedding: "[0.1]" }],
    });
    const storage = makeStorage({
      fetchUserInteractions: mock.fn(async () => []),
    });
    const engine = new RecEngine(
      storage,
      makeVectorDb(),
      makeEmbedding(),
      testSchema,
      rawDb
    );

    await engine.bootstrapProfiles({ force: false });

    const fetchCalls = (
      storage.fetchUserInteractions as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    const calledUserIds = fetchCalls.map((c) => c.arguments[0] as string);
    assert.ok(
      !calledUserIds.includes("u1"),
      "u1 should be skipped (already profiled)"
    );
    assert.ok(calledUserIds.includes("u2"), "u2 should be processed");
  });

  it("processes all users when force=true ignoring existing profiles", async () => {
    const rawDb = makeRawDb({
      video_views: [{ user_id: "u1" }, { user_id: "u2" }],
      video_likes: [],
      rec_user_profiles: [{ user_id: "u1", embedding: "[0.1]" }],
    });
    const storage = makeStorage({
      fetchUserInteractions: mock.fn(async () => []),
    });
    const engine = new RecEngine(
      storage,
      makeVectorDb(),
      makeEmbedding(),
      testSchema,
      rawDb
    );

    await engine.bootstrapProfiles({ force: true });

    const fetchCalls = (
      storage.fetchUserInteractions as unknown as ReturnType<typeof mock.fn>
    ).mock.calls;
    const calledUserIds = fetchCalls.map((c) => c.arguments[0] as string);
    assert.deepEqual(calledUserIds.sort(), ["u1", "u2"]);
  });

  it("never exceeds concurrency simultaneous updateUserProfile calls", async () => {
    const rawDb = makeRawDb({
      video_views: [
        { user_id: "u1" },
        { user_id: "u2" },
        { user_id: "u3" },
        { user_id: "u4" },
        { user_id: "u5" },
        { user_id: "u6" },
      ],
      video_likes: [],
      rec_user_profiles: [],
    });

    let maxConcurrent = 0;
    let current = 0;
    const storage = makeStorage({
      fetchUserInteractions: mock.fn(async () => {
        current++;
        if (current > maxConcurrent) maxConcurrent = current;
        await new Promise((r) => setTimeout(r, 5));
        current--;
        return [];
      }),
    });

    const engine = new RecEngine(
      storage,
      makeVectorDb(),
      makeEmbedding(),
      testSchema,
      rawDb
    );
    await engine.bootstrapProfiles({ concurrency: 2, force: true });

    assert.ok(
      maxConcurrent <= 2,
      `Expected max 2 concurrent, got ${maxConcurrent}`
    );
  });

  it("calls onProgress after each chunk", async () => {
    const rawDb = makeRawDb({
      video_views: [{ user_id: "u1" }, { user_id: "u2" }, { user_id: "u3" }],
      video_likes: [],
      rec_user_profiles: [],
    });
    const storage = makeStorage({
      fetchUserInteractions: mock.fn(async () => []),
    });

    const progressCalls: [number, number][] = [];
    const engine = new RecEngine(
      storage,
      makeVectorDb(),
      makeEmbedding(),
      testSchema,
      rawDb
    );

    await engine.bootstrapProfiles({
      concurrency: 2,
      force: true,
      onProgress: (done, total) => {
        progressCalls.push([done, total]);
      },
    });

    assert.ok(progressCalls.length >= 1);
    const lastCall = progressCalls[progressCalls.length - 1]!;
    assert.equal(lastCall[0], 3);
    assert.equal(lastCall[1], 3);
  });
});
