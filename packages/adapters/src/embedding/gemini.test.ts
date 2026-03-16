import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { EmbeddingError } from "@recvector/sdk";
import { GeminiEmbeddingModel } from "./gemini.js";

// ---------------------------------------------------------------------------
// Mock Gemini client
// ---------------------------------------------------------------------------

function makeGeminiMock(values: number[] = [0.1, 0.2, 0.3]) {
  return {
    models: {
      embedContent: mock.fn(async () => ({
        embeddings: [{ values }],
      })),
    },
  };
}

class TestableGeminiModel extends GeminiEmbeddingModel {
  constructor(mockAi = makeGeminiMock()) {
    super({ provider: "gemini", apiKey: "test-key", model: "text-embedding-004", dimensions: 768 });
    (this as unknown as Record<string, unknown>)["ai"] = mockAi;
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("GeminiEmbeddingModel", () => {
  describe("constructor", () => {
    it("throws EmbeddingError when apiKey is missing", () => {
      assert.throws(
        () => new GeminiEmbeddingModel({ provider: "gemini", model: "text-embedding-004", dimensions: 768 }),
        (err: unknown) => {
          assert.ok(err instanceof EmbeddingError);
          assert.ok((err as EmbeddingError).message.includes("apiKey"));
          return true;
        },
      );
    });
  });

  describe("embed", () => {
    it("returns embedding values from Gemini response", async () => {
      const model = new TestableGeminiModel(makeGeminiMock([0.5, 0.6, 0.7]));
      const result = await model.embed("hello");
      assert.deepEqual(result, [0.5, 0.6, 0.7]);
    });

    it("throws EmbeddingError when response has no embeddings", async () => {
      const mockAi = { models: { embedContent: mock.fn(async () => ({ embeddings: [] })) } };
      const model = new TestableGeminiModel(mockAi);

      await assert.rejects(
        () => model.embed("hello"),
        (err: unknown) => {
          assert.ok(err instanceof EmbeddingError);
          return true;
        },
      );
    });

    it("wraps API errors as EmbeddingError", async () => {
      const mockAi = { models: { embedContent: mock.fn(async () => { throw new Error("quota exceeded"); }) } };
      const model = new TestableGeminiModel(mockAi);

      await assert.rejects(
        () => model.embed("hello"),
        (err: unknown) => {
          assert.ok(err instanceof EmbeddingError);
          return true;
        },
      );
    });
  });

  describe("embedBatch", () => {
    it("fans out embed calls for each text", async () => {
      const mockAi = makeGeminiMock([0.1, 0.2]);
      const model = new TestableGeminiModel(mockAi);
      const results = await model.embedBatch(["a", "b", "c"]);
      assert.equal(results.length, 3);
      assert.equal(mockAi.models.embedContent.mock.calls.length, 3);
    });
  });
});
