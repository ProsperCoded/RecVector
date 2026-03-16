import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeWeightedEmbedding, buildFeatureText, incrementalProfileUpdate } from "./profile.js";

// ---------------------------------------------------------------------------
// buildFeatureText
// ---------------------------------------------------------------------------

describe("buildFeatureText", () => {
  it("concatenates scalar feature values", () => {
    const entity = { entityId: "e1", features: { genre: "sci-fi", year: 2001 } };
    const text = buildFeatureText(entity);
    assert.ok(text.includes("sci-fi"));
    assert.ok(text.includes("2001"));
  });

  it("flattens array feature values", () => {
    const entity = { entityId: "e1", features: { tags: ["action", "drama"] } };
    const text = buildFeatureText(entity);
    assert.ok(text.includes("action"));
    assert.ok(text.includes("drama"));
  });

  it("skips null/undefined values", () => {
    const entity = { entityId: "e1", features: { genre: null, title: "Inception" } };
    const text = buildFeatureText(entity);
    assert.ok(!text.includes("null"));
    assert.ok(text.includes("Inception"));
  });
});

// ---------------------------------------------------------------------------
// incrementalProfileUpdate
// ---------------------------------------------------------------------------

describe("incrementalProfileUpdate", () => {
  it("returns entity vector as-is when no existing profile", () => {
    const { vector, weight } = incrementalProfileUpdate({
      existingProfile: null,
      existingWeight: 1.0,
      newEntityVector: [1.0, 0.0],
      newWeight: 1.0,
    });
    assert.deepEqual(vector, [1.0, 0.0]);
    assert.equal(weight, 1.0);
  });

  it("nudges existing profile toward new entity vector proportionally", () => {
    // existing weight=3, new weight=1 → new profile should be 75% old + 25% new
    const { vector, weight } = incrementalProfileUpdate({
      existingProfile: [1.0, 0.0],
      existingWeight: 3.0,
      newEntityVector: [0.0, 1.0],
      newWeight: 1.0,
    });
    assert.ok(Math.abs(vector[0]! - 0.75) < 1e-9);
    assert.ok(Math.abs(vector[1]! - 0.25) < 1e-9);
    assert.equal(weight, 4.0);
  });

  it("returns existing profile unchanged on dimension mismatch", () => {
    const existing = [1.0, 0.0];
    const { vector } = incrementalProfileUpdate({
      existingProfile: existing,
      existingWeight: 1.0,
      newEntityVector: [0.5, 0.5, 0.5], // wrong dims
      newWeight: 1.0,
    });
    assert.deepEqual(vector, existing);
  });

  it("accumulates weight correctly across multiple updates", () => {
    // Simulate 3 sequential nudges
    let state = incrementalProfileUpdate({
      existingProfile: null,
      existingWeight: 0,
      newEntityVector: [1.0, 0.0],
      newWeight: 1.0,
    });
    state = incrementalProfileUpdate({
      existingProfile: state.vector,
      existingWeight: state.weight,
      newEntityVector: [0.0, 1.0],
      newWeight: 1.0,
    });
    state = incrementalProfileUpdate({
      existingProfile: state.vector,
      existingWeight: state.weight,
      newEntityVector: [1.0, 0.0],
      newWeight: 1.0,
    });
    // 2 updates toward [1,0] and 1 toward [0,1] → should be ~[0.667, 0.333]
    assert.ok(Math.abs(state.vector[0]! - 2/3) < 1e-9);
    assert.ok(Math.abs(state.vector[1]! - 1/3) < 1e-9);
    assert.equal(state.weight, 3.0);
  });
});

// ---------------------------------------------------------------------------
// computeWeightedEmbedding
// ---------------------------------------------------------------------------

describe("computeWeightedEmbedding", () => {
  const now = new Date("2026-01-10T00:00:00Z");

  it("returns null for empty input", () => {
    const result = computeWeightedEmbedding([], {}, now);
    assert.equal(result, null);
  });

  it("returns the single embedding (normalized) for one interaction", () => {
    const embedding = [1.0, 0.0];
    const interaction = { entityId: "e1", type: "like", timestamp: now };
    const result = computeWeightedEmbedding(
      [{ interaction, embedding, baseWeight: 1.0 }],
      { time_decay_factor: 1.0 },
      now,
    );
    assert.ok(result !== null);
    assert.ok(Math.abs(result[0]! - 1.0) < 1e-9);
    assert.ok(Math.abs(result[1]! - 0.0) < 1e-9);
  });

  it("weights more recent interactions higher with decay < 1", () => {
    // recent interaction (age 0 days) vs old interaction (age 7 days)
    const recent = new Date(now);
    const old = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const inputs = [
      {
        interaction: { entityId: "e1", type: "like", timestamp: recent },
        embedding: [1.0, 0.0],
        baseWeight: 1.0,
      },
      {
        interaction: { entityId: "e2", type: "like", timestamp: old },
        embedding: [0.0, 1.0],
        baseWeight: 1.0,
      },
    ];

    const result = computeWeightedEmbedding(inputs, { time_decay_factor: 0.9 }, now);
    assert.ok(result !== null);
    // Recent interaction points toward [1,0], old toward [0,1]
    // With decay the recent should dominate → result[0] > result[1]
    assert.ok(result[0]! > result[1]!);
  });

  it("blends two same-age interactions by base_weight", () => {
    const ts = now;
    const inputs = [
      {
        interaction: { entityId: "e1", type: "like", timestamp: ts },
        embedding: [1.0, 0.0],
        baseWeight: 3.0, // 3× weight
      },
      {
        interaction: { entityId: "e2", type: "view", timestamp: ts },
        embedding: [0.0, 1.0],
        baseWeight: 1.0,
      },
    ];

    const result = computeWeightedEmbedding(inputs, { time_decay_factor: 1.0 }, now);
    assert.ok(result !== null);
    // Expected: [3/4, 1/4]
    assert.ok(Math.abs(result[0]! - 0.75) < 1e-9);
    assert.ok(Math.abs(result[1]! - 0.25) < 1e-9);
  });
});
