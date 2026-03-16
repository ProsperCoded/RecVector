import { describe, it, mock, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { DbAdapterError } from "@recvector/sdk";
import type { RecVectorSchema } from "@recvector/sdk";
import { KnexStorageAdapter } from "./knex.js";
import type { Knex } from "knex";

// ---------------------------------------------------------------------------
// Minimal schema fixture
// ---------------------------------------------------------------------------

const testSchema: RecVectorSchema = {
  version: "1.0",
  connections: {
    user: { table: "users", id_column: "id" },
    entity: { table: "videos", id_column: "id" },
    interactions: [
      { name: "view", table: "video_views", user_fk: "user_id", entity_fk: "video_id", timestamp_column: "created_at", base_weight: 0.3 },
      { name: "like", table: "video_likes", user_fk: "user_id", entity_fk: "video_id", timestamp_column: "created_at", base_weight: 1.0 },
    ],
  },
  features: {
    from_entity_table: "videos",
    mappings: [
      { name: "genre", type: "categorical", source: { mode: "column", column: "genre" } },
    ],
  },
  aggregation: { batch_thresholds: {}, time_fallback_hours: 24 },
  ranking: { similarity_weight: 0.8, popularity_weight: 0.2, time_decay_factor: 0.95 },
};

// ---------------------------------------------------------------------------
// Mock Knex builder
// ---------------------------------------------------------------------------

type QueryResult = Record<string, unknown>[];

/**
 * Creates a minimal chainable Knex query builder mock.
 * `rows` is what .first() / awaiting the query returns.
 */
function makeQueryBuilder(rows: QueryResult = []) {
  const builder: Record<string, unknown> = {};
  const chainMethods = ["where", "whereIn", "select", "join", "orderBy", "limit", "offset"] as const;
  for (const m of chainMethods) {
    builder[m] = mock.fn(() => builder);
  }
  builder["first"] = mock.fn(async () => rows[0] ?? undefined);
  // Make builder thenable so `await db(table)` returns rows
  builder["then"] = (resolve: (v: QueryResult) => void) => resolve(rows);
  const mergeFn = mock.fn(async () => [1]);
  const onConflictFn = mock.fn(() => ({ merge: mergeFn }));
  builder["onConflict"] = onConflictFn;
  builder["insert"] = mock.fn(() => ({ onConflict: onConflictFn }));
  builder["update"] = mock.fn(async () => 1);
  return builder;
}

function makeMockDb(queryRows: QueryResult = [], profileRow?: Record<string, unknown>) {
  const db = mock.fn((table: string) => {
    // Return profile rows for rec_user_profiles, otherwise queryRows
    const rows = table === "rec_user_profiles" && profileRow ? [profileRow] : queryRows;
    return makeQueryBuilder(rows);
  }) as unknown as Knex;

  (db as unknown as Record<string, unknown>)["schema"] = {
    hasTable: mock.fn(async () => true),
    createTable: mock.fn(async () => {}),
  };

  (db as unknown as Record<string, unknown>)["transaction"] = mock.fn(async (fn: (trx: Knex) => Promise<unknown>) => {
    return fn(db);
  });

  return db;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("KnexStorageAdapter", () => {
  describe("fetchUserInteractions", () => {
    it("queries each interaction table and returns Interaction[]", async () => {
      const rows = [{ entity_id: "v1", timestamp: "2026-01-01T00:00:00Z" }];
      const db = makeMockDb(rows);
      const adapter = new KnexStorageAdapter(db, testSchema);

      const result = await adapter.fetchUserInteractions("u1");

      // 2 interaction tables queried
      assert.equal((db as unknown as ReturnType<typeof mock.fn>).mock.calls.length, 2);
      // 2 results (one per interaction type)
      assert.equal(result.length, 2);
      assert.equal(result[0]!.entityId, "v1");
      assert.equal(result[0]!.type, "view");
      assert.equal(result[1]!.type, "like");
    });

    it("applies since filter when provided", async () => {
      const db = makeMockDb([]);
      const adapter = new KnexStorageAdapter(db, testSchema);
      const since = new Date("2026-01-01");

      await adapter.fetchUserInteractions("u1", since);

      // Get the query builder for the first call
      const builder = (db as unknown as ReturnType<typeof mock.fn>).mock.calls[0]!.result as ReturnType<typeof makeQueryBuilder>;
      const whereCalls = (builder["where"] as ReturnType<typeof mock.fn>).mock.calls;
      // Should have been called with the since filter
      const sinceCall = whereCalls.find((c) => c.arguments[2] instanceof Date);
      assert.ok(sinceCall, "Expected a where call with a Date argument for since filter");
    });

    it("wraps errors as DbAdapterError", async () => {
      const db = mock.fn(() => { throw new Error("connection refused"); }) as unknown as Knex;
      (db as unknown as Record<string, unknown>)["schema"] = { hasTable: mock.fn(async () => true) };
      const adapter = new KnexStorageAdapter(db, testSchema);

      await assert.rejects(
        () => adapter.fetchUserInteractions("u1"),
        (err: unknown) => {
          assert.ok(err instanceof DbAdapterError);
          return true;
        },
      );
    });
  });

  describe("fetchEntityById", () => {
    it("returns null when entity not found", async () => {
      const db = makeMockDb([]);
      const adapter = new KnexStorageAdapter(db, testSchema);
      const result = await adapter.fetchEntityById("missing");
      assert.equal(result, null);
    });

    it("returns Entity with features extracted from column mappings", async () => {
      const rows = [{ id: "v1", genre: "sci-fi", title: "Interstellar" }];
      const db = makeMockDb(rows);
      const adapter = new KnexStorageAdapter(db, testSchema);

      const result = await adapter.fetchEntityById("v1");
      assert.ok(result !== null);
      assert.equal(result.entityId, "v1");
      assert.equal(result.features["genre"], "sci-fi");
    });
  });

  describe("fetchEntitiesBatch", () => {
    it("returns empty array for empty input", async () => {
      const db = makeMockDb([]);
      const adapter = new KnexStorageAdapter(db, testSchema);
      const result = await adapter.fetchEntitiesBatch([]);
      assert.deepEqual(result, []);
    });

    it("returns Entity[] for multiple ids", async () => {
      const rows = [
        { id: "v1", genre: "sci-fi" },
        { id: "v2", genre: "action" },
      ];
      const db = makeMockDb(rows);
      const adapter = new KnexStorageAdapter(db, testSchema);
      const result = await adapter.fetchEntitiesBatch(["v1", "v2"]);
      assert.equal(result.length, 2);
    });
  });

  describe("fetchEntityStats", () => {
    it("returns null when no stats row exists", async () => {
      const db = makeMockDb([]);
      const adapter = new KnexStorageAdapter(db, testSchema);
      const result = await adapter.fetchEntityStats("v1");
      assert.equal(result, null);
    });

    it("returns EntityStats with parsed feedbackCounts", async () => {
      const statsRow = { entity_id: "v1", feedback_counts: '{"likes":42}', version: "1.0" };
      const db = makeMockDb([statsRow]);
      const adapter = new KnexStorageAdapter(db, testSchema);

      const result = await adapter.fetchEntityStats("v1");
      assert.ok(result !== null);
      assert.equal(result.entityId, "v1");
      assert.equal(result.feedbackCounts["likes"], 42);
    });
  });

  describe("upsertUserProfile", () => {
    it("calls insert with correct row shape", async () => {
      const db = makeMockDb([]);
      const adapter = new KnexStorageAdapter(db, testSchema);

      await adapter.upsertUserProfile({
        userId: "u1",
        embedding: [0.1, 0.2],
        lastUpdated: new Date("2026-01-01"),
        version: "1.0",
        interactionCountSinceUpdate: 0,
      });

      const builder = (db as unknown as ReturnType<typeof mock.fn>).mock.calls[0]!.result as ReturnType<typeof makeQueryBuilder>;
      const insertCall = (builder["insert"] as ReturnType<typeof mock.fn>).mock.calls[0];
      assert.ok(insertCall, "Expected insert to be called");
      const row = insertCall.arguments[0] as Record<string, unknown>;
      assert.equal(row["user_id"], "u1");
      assert.equal(row["embedding"], JSON.stringify([0.1, 0.2]));
    });
  });

  describe("fetchUserProfile", () => {
    it("returns null when no profile exists", async () => {
      const db = makeMockDb([], undefined);
      const adapter = new KnexStorageAdapter(db, testSchema);
      const result = await adapter.fetchUserProfile("u1");
      assert.equal(result, null);
    });

    it("returns UserProfile with deserialized embedding", async () => {
      const profileRow = {
        user_id: "u1",
        embedding: "[0.1,0.2,0.3]",
        last_updated: "2026-01-01T00:00:00.000Z",
        version: "1.0",
        interaction_count_since_update: 5,
      };
      const db = makeMockDb([], profileRow);
      const adapter = new KnexStorageAdapter(db, testSchema);

      const result = await adapter.fetchUserProfile("u1");
      assert.ok(result !== null);
      assert.equal(result.userId, "u1");
      assert.deepEqual(result.embedding, [0.1, 0.2, 0.3]);
      assert.equal(result.interactionCountSinceUpdate, 5);
    });
  });

  describe("incrementInteractionCounter", () => {
    it("inserts stub row with count=1 when no profile exists", async () => {
      // transaction mock calls fn with the db
      const db = makeMockDb([], undefined); // no existing profile
      const adapter = new KnexStorageAdapter(db, testSchema);

      const count = await adapter.incrementInteractionCounter("u1", "like");
      assert.equal(count, 1);
    });

    it("increments existing counter and returns new value", async () => {
      const profileRow = {
        user_id: "u1",
        embedding: "[]",
        last_updated: "2026-01-01",
        version: "1.0",
        interaction_count_since_update: 4,
      };
      const db = makeMockDb([], profileRow);
      const adapter = new KnexStorageAdapter(db, testSchema);

      const count = await adapter.incrementInteractionCounter("u1", "view");
      assert.equal(count, 5);
    });
  });
});
