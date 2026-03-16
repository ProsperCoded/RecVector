import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { EmbeddingError } from "@recvector/sdk";

// ---------------------------------------------------------------------------
// Mock OpenAI client
// ---------------------------------------------------------------------------

const mockEmbeddingsCreate = mock.fn(async (args: { model: string; input: string[] }) => ({
  data: args.input.map((_, i) => ({ embedding: [i * 0.1, i * 0.2, i * 0.3] })),
}));

// Patch the openai module before importing OpenAIEmbeddingModel
// We use a factory approach: create a subclass that accepts an injected client
import { OpenAIEmbeddingModel } from "./openai.js";

class TestableOpenAIModel extends OpenAIEmbeddingModel {
  constructor() {
    super({ provider: "openai", apiKey: "test-key", model: "text-embedding-3-small", dimensions: 1536 });
    // Inject mock client
    (this as unknown as Record<string, unknown>)["client"] = { embeddings: { create: mockEmbeddingsCreate } };
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("OpenAIEmbeddingModel", () => {
  describe("constructor", () => {
    it("throws EmbeddingError when apiKey is missing", () => {
      assert.throws(
        () => new OpenAIEmbeddingModel({ provider: "openai", model: "text-embedding-3-small", dimensions: 1536 }),
        (err: unknown) => {
          assert.ok(err instanceof EmbeddingError);
          assert.ok((err as EmbeddingError).message.includes("apiKey"));
          return true;
        },
      );
    });
  });

  describe("embed", () => {
    it("returns the embedding vector for a single text", async () => {
      mockEmbeddingsCreate.mock.resetCalls();
      const model = new TestableOpenAIModel();
      const result = await model.embed("hello world");
      assert.deepEqual(result, [0, 0, 0]); // first item: i=0
    });

    it("calls embedBatch with a single-element array", async () => {
      mockEmbeddingsCreate.mock.resetCalls();
      const model = new TestableOpenAIModel();
      await model.embed("test");
      assert.equal(mockEmbeddingsCreate.mock.calls.length, 1);
      assert.deepEqual(mockEmbeddingsCreate.mock.calls[0]!.arguments[0].input, ["test"]);
    });
  });

  describe("embedBatch", () => {
    it("returns embeddings for multiple texts", async () => {
      mockEmbeddingsCreate.mock.resetCalls();
      const model = new TestableOpenAIModel();
      const results = await model.embedBatch(["text1", "text2"]);
      assert.equal(results.length, 2);
      assert.deepEqual(results[0], [0, 0, 0]);
      assert.deepEqual(results[1], [0.1, 0.2, 0.3]);
    });

    it("wraps API errors as EmbeddingError", async () => {
      const model = new TestableOpenAIModel();
      (model as unknown as Record<string, unknown>)["client"] = {
        embeddings: { create: mock.fn(async () => { throw new Error("rate limited"); }) },
      };

      await assert.rejects(
        () => model.embedBatch(["text"]),
        (err: unknown) => {
          assert.ok(err instanceof EmbeddingError);
          return true;
        },
      );
    });
  });
});
