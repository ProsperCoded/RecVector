import { describe, it, mock, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { VectorDbError } from "@recvector/sdk";

// ---------------------------------------------------------------------------
// In-memory Chroma collection mock
// ---------------------------------------------------------------------------

type MockStore = Map<
  string,
  { embedding: number[]; metadata: Record<string, unknown> }
>;

function makeMockCollection(store: MockStore) {
  return {
    upsert: mock.fn(
      async (args: {
        ids: string[];
        embeddings?: number[][];
        metadatas?: Record<string, unknown>[];
      }) => {
        for (let i = 0; i < args.ids.length; i++) {
          store.set(args.ids[i]!, {
            embedding: args.embeddings?.[i] ?? [],
            metadata: args.metadatas?.[i] ?? {},
          });
        }
      }
    ),
    query: mock.fn(
      async (args: {
        queryEmbeddings?: number[][];
        nResults?: number;
        where?: unknown;
      }) => {
        const entries = [...store.entries()].slice(0, args.nResults ?? 10);
        return {
          ids: [entries.map(([id]) => id)],
          distances: [entries.map((_, i) => i * 0.1)],
          metadatas: [entries.map(([, v]) => v.metadata)],
        };
      }
    ),
    get: mock.fn(async (args: { ids?: string[]; include?: string[] }) => {
      const ids = args.ids ?? [...store.keys()];
      const found = ids.filter((id) => store.has(id));
      return {
        ids: found,
        embeddings: found.map((id) => store.get(id)!.embedding),
      };
    }),
    delete: mock.fn(async (args: { ids?: string[] }) => {
      for (const id of args.ids ?? []) store.delete(id);
    }),
  };
}

type MockCollection = ReturnType<typeof makeMockCollection>;

// Mock ChromaClient
function makeMockChromaClient(collection: MockCollection) {
  return {
    getOrCreateCollection: mock.fn(async () => collection),
  };
}

// ---------------------------------------------------------------------------
// We need to inject the mock - patch via module-level approach using a
// factory wrapper so ChromaVectorClient accepts an injected client for testing.
// Instead, we test via the class directly with dependency injection by
// exposing a test-only constructor overload pattern via casting.
// ---------------------------------------------------------------------------

// Since ChromaVectorClient creates ChromaClient internally, we test behavior
// by sub-classing and overriding getCollection via protected access in tests.
// Simpler: extract testable logic and test integration at the mock boundary.

// For clean unit testing without a real Chroma server, we use a lightweight
// wrapper approach: create a subclass that overrides the internal client.
import { ChromaVectorClient } from "./chroma.js";

class TestableChromaClient extends ChromaVectorClient {
  private _mockCollection: MockCollection;

  constructor(mockCollection: MockCollection) {
    super({
      type: "chroma",
      url: "http://localhost:8000",
      collection: "test_col",
    });
    this._mockCollection = mockCollection;
    // Override the internal client with our mock
    (this as unknown as Record<string, unknown>)["client"] =
      makeMockChromaClient(mockCollection);
    // Clear collection cache so getCollection calls our mock
    (this as unknown as Record<string, unknown>)["collectionCache"] = new Map();
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("ChromaVectorClient", () => {
  describe("constructor validation", () => {
    it("throws VectorDbError when url is missing", () => {
      assert.throws(
        () =>
          new ChromaVectorClient({
            type: "chroma",
            url: "",
            collection: "col",
          }),
        (err: unknown) => {
          assert.ok(err instanceof VectorDbError);
          assert.ok((err as VectorDbError).message.includes("url"));
          return true;
        }
      );
    });

    it("throws VectorDbError when collection is missing", () => {
      assert.throws(
        () =>
          new ChromaVectorClient({
            type: "chroma",
            url: "http://localhost:8000",
            collection: "",
          }),
        (err: unknown) => {
          assert.ok(err instanceof VectorDbError);
          assert.ok((err as VectorDbError).message.includes("collection"));
          return true;
        }
      );
    });
  });

  describe("upsertVectors", () => {
    let store: MockStore;
    let mockCol: MockCollection;
    let client: TestableChromaClient;

    beforeEach(() => {
      store = new Map();
      mockCol = makeMockCollection(store);
      client = new TestableChromaClient(mockCol);
    });

    it("calls collection.upsert with ids and embeddings", async () => {
      await client.upsertVectors({
        ids: ["a", "b"],
        vectors: [
          [1, 2],
          [3, 4],
        ],
      });
      assert.equal(mockCol.upsert.mock.calls.length, 1);
      const call = mockCol.upsert.mock.calls[0]!.arguments[0];
      assert.deepEqual(call.ids, ["a", "b"]);
      assert.deepEqual(call.embeddings, [
        [1, 2],
        [3, 4],
      ]);
    });

    it("includes metadata when provided", async () => {
      await client.upsertVectors({
        ids: ["a"],
        vectors: [[1, 2]],
        metadata: [{ genre: "sci-fi" }],
      });
      const call = mockCol.upsert.mock.calls[0]!.arguments[0];
      assert.deepEqual(call.metadatas, [{ genre: "sci-fi" }]);
    });

    it("uses namespaced collection name when namespace provided", async () => {
      const mockClient = (client as unknown as Record<string, unknown>)[
        "client"
      ] as ReturnType<typeof makeMockChromaClient>;
      await client.upsertVectors({
        ids: ["a"],
        vectors: [[1]],
        namespace: "tenant1",
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const callArgs = (mockClient.getOrCreateCollection.mock.calls as any[])[0]
        .arguments[0];
      assert.equal(callArgs.name, "test_col__tenant1");
    });

    it("uses base collection name when no namespace", async () => {
      const mockClient = (client as unknown as Record<string, unknown>)[
        "client"
      ] as ReturnType<typeof makeMockChromaClient>;
      await client.upsertVectors({ ids: ["a"], vectors: [[1]] });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const callArgs = (mockClient.getOrCreateCollection.mock.calls as any[])[0]
        .arguments[0];
      assert.equal(callArgs.name, "test_col");
    });
  });

  describe("query", () => {
    let store: MockStore;
    let mockCol: MockCollection;
    let client: TestableChromaClient;

    beforeEach(() => {
      store = new Map([
        ["e1", { embedding: [1, 0], metadata: { genre: "sci-fi" } }],
        ["e2", { embedding: [0, 1], metadata: { genre: "action" } }],
      ]);
      mockCol = makeMockCollection(store);
      client = new TestableChromaClient(mockCol);
    });

    it("returns VectorQueryResult[] with correct shape", async () => {
      const results = await client.query({ vector: [1, 0], topK: 2 });
      assert.equal(results.length, 2);
      assert.ok(typeof results[0]!.id === "string");
      assert.ok(typeof results[0]!.score === "number");
    });

    it("converts cosine distance to similarity score (1 - distance)", async () => {
      const results = await client.query({ vector: [1, 0], topK: 2 });
      // mock returns distances [0, 0.1] → scores [1, 0.9]
      assert.equal(results[0]!.score, 1);
      assert.ok(Math.abs(results[1]!.score - 0.9) < 0.001);
    });

    it("passes filter as where clause to collection.query", async () => {
      await client.query({
        vector: [1, 0],
        topK: 2,
        filter: { genre: "sci-fi" },
      });
      const call = mockCol.query.mock.calls[0]!.arguments[0];
      assert.deepEqual(call.where, { genre: "sci-fi" });
    });

    it("passes nResults to collection.query", async () => {
      await client.query({ vector: [1, 0], topK: 5 });
      const call = mockCol.query.mock.calls[0]!.arguments[0];
      assert.equal(call.nResults, 5);
    });
  });

  describe("fetchByIds", () => {
    let store: MockStore;
    let mockCol: MockCollection;
    let client: TestableChromaClient;

    beforeEach(() => {
      store = new Map([
        ["e1", { embedding: [0.1, 0.2], metadata: {} }],
        ["e2", { embedding: [0.3, 0.4], metadata: {} }],
      ]);
      mockCol = makeMockCollection(store);
      client = new TestableChromaClient(mockCol);
    });

    it("returns stored vectors for given ids", async () => {
      const results = await client.fetchByIds({ ids: ["e1", "e2"] });
      assert.equal(results.length, 2);
      assert.deepEqual(results.find((r) => r.id === "e1")?.vector, [0.1, 0.2]);
      assert.deepEqual(results.find((r) => r.id === "e2")?.vector, [0.3, 0.4]);
    });

    it("returns empty array for ids not in the store", async () => {
      const results = await client.fetchByIds({ ids: ["missing"] });
      assert.equal(results.length, 0);
    });

    it("passes include: ['embeddings'] to collection.get", async () => {
      await client.fetchByIds({ ids: ["e1"] });
      const call = mockCol.get.mock.calls[0]!.arguments[0];
      assert.ok(call.include?.includes("embeddings"));
    });
  });

  describe("delete", () => {
    let store: MockStore;
    let mockCol: MockCollection;
    let client: TestableChromaClient;

    beforeEach(() => {
      store = new Map([["e1", { embedding: [1], metadata: {} }]]);
      mockCol = makeMockCollection(store);
      client = new TestableChromaClient(mockCol);
    });

    it("calls collection.delete with ids", async () => {
      await client.delete({ ids: ["e1"] });
      assert.equal(mockCol.delete.mock.calls.length, 1);
      assert.deepEqual(mockCol.delete.mock.calls[0]!.arguments[0].ids, ["e1"]);
    });
  });

  describe("error wrapping", () => {
    it("wraps upsert errors as VectorDbError", async () => {
      const store: MockStore = new Map();
      const mockCol = makeMockCollection(store);
      mockCol.upsert = mock.fn(async () => {
        throw new Error("chroma down");
      });
      const client = new TestableChromaClient(mockCol);

      await assert.rejects(
        () => client.upsertVectors({ ids: ["a"], vectors: [[1]] }),
        (err: unknown) => {
          assert.ok(err instanceof VectorDbError);
          return true;
        }
      );
    });

    it("wraps query errors as VectorDbError", async () => {
      const store: MockStore = new Map();
      const mockCol = makeMockCollection(store);
      mockCol.query = mock.fn(async () => {
        throw new Error("chroma down");
      });
      const client = new TestableChromaClient(mockCol);

      await assert.rejects(
        () => client.query({ vector: [1], topK: 5 }),
        (err: unknown) => {
          assert.ok(err instanceof VectorDbError);
          return true;
        }
      );
    });

    it("wraps fetchByIds errors as VectorDbError", async () => {
      const store: MockStore = new Map();
      const mockCol = makeMockCollection(store);
      mockCol.get = mock.fn(async () => {
        throw new Error("chroma down");
      });
      const client = new TestableChromaClient(mockCol);

      await assert.rejects(
        () => client.fetchByIds({ ids: ["a"] }),
        (err: unknown) => {
          assert.ok(err instanceof VectorDbError);
          return true;
        }
      );
    });

    it("wraps delete errors as VectorDbError", async () => {
      const store: MockStore = new Map();
      const mockCol = makeMockCollection(store);
      mockCol.delete = mock.fn(async () => {
        throw new Error("chroma down");
      });
      const client = new TestableChromaClient(mockCol);

      await assert.rejects(
        () => client.delete({ ids: ["a"] }),
        (err: unknown) => {
          assert.ok(err instanceof VectorDbError);
          return true;
        }
      );
    });
  });
});
