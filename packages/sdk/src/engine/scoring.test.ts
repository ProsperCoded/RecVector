import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { scoreResults, rankAndSlice } from "./scoring.js";
import type { VectorQueryResult, EntityStats } from "../types.js";

describe("scoreResults", () => {
  it("blends similarity and popularity correctly", () => {
    const vectorResults: VectorQueryResult[] = [
      { id: "e1", score: 0.9 },
      { id: "e2", score: 0.5 },
    ];

    const statsMap = new Map<string, EntityStats>([
      ["e1", { entityId: "e1", feedbackCounts: { likes: 9 } }], // log(1+9) ≈ 2.303
      ["e2", { entityId: "e2", feedbackCounts: { likes: 0 } }], // log(1+0) = 0
    ]);

    const results = scoreResults(vectorResults, statsMap, {
      similarity_weight: 0.8,
      popularity_weight: 0.2,
    });

    assert.equal(results.length, 2);

    const e1 = results.find((r) => r.entityId === "e1")!;
    const e2 = results.find((r) => r.entityId === "e2")!;

    // e1: 0.8*0.9 + 0.2*log(10) ≈ 0.72 + 0.46 = 1.18
    const expectedE1 = 0.8 * 0.9 + 0.2 * Math.log1p(9);
    assert.ok(Math.abs(e1.score - expectedE1) < 1e-9);

    // e2: 0.8*0.5 + 0.2*0 = 0.4
    assert.ok(Math.abs(e2.score - 0.4) < 1e-9);
  });

  it("handles missing stats (treats as 0 interactions)", () => {
    const vectorResults: VectorQueryResult[] = [{ id: "e1", score: 0.7 }];
    const statsMap = new Map<string, EntityStats>();

    const results = scoreResults(vectorResults, statsMap, {
      similarity_weight: 0.8,
      popularity_weight: 0.2,
    });

    // 0.8*0.7 + 0.2*log(1) = 0.56 + 0 = 0.56
    assert.ok(Math.abs(results[0]!.score - 0.56) < 1e-9);
  });

  it("uses default weights when not specified", () => {
    const vectorResults: VectorQueryResult[] = [{ id: "e1", score: 1.0 }];
    const statsMap = new Map<string, EntityStats>();

    const results = scoreResults(vectorResults, statsMap, {});
    // default: 0.8*1.0 + 0.2*0 = 0.8
    assert.ok(Math.abs(results[0]!.score - 0.8) < 1e-9);
  });
});

describe("rankAndSlice", () => {
  it("sorts by score descending", () => {
    const recs = [
      { entityId: "e1", score: 0.5 },
      { entityId: "e2", score: 0.9 },
      { entityId: "e3", score: 0.1 },
    ];
    const result = rankAndSlice(recs, 10);
    assert.equal(result[0]!.entityId, "e2");
    assert.equal(result[1]!.entityId, "e1");
    assert.equal(result[2]!.entityId, "e3");
  });

  it("slices to topK", () => {
    const recs = [
      { entityId: "e1", score: 0.9 },
      { entityId: "e2", score: 0.8 },
      { entityId: "e3", score: 0.7 },
    ];
    const result = rankAndSlice(recs, 2);
    assert.equal(result.length, 2);
    assert.equal(result[0]!.entityId, "e1");
  });

  it("does not mutate original array", () => {
    const recs = [
      { entityId: "e1", score: 0.5 },
      { entityId: "e2", score: 0.9 },
    ];
    rankAndSlice(recs, 10);
    assert.equal(recs[0]!.entityId, "e1"); // original order preserved
  });
});
