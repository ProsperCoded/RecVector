import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateSchema } from "./validate.js";
import { SchemaValidationError } from "../types.js";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const minimalInteraction = {
  name: "view",
  table: "video_views",
  user_fk: "user_id",
  entity_fk: "video_id",
  timestamp_column: "created_at",
  base_weight: 0.5,
};

const minimalSchema = {
  version: "1.0",
  connections: {
    user: { table: "users", id_column: "id" },
    entity: { table: "videos", id_column: "id" },
    interactions: [minimalInteraction],
  },
};

function invalidates(raw: unknown, expectedField?: string): void {
  assert.throws(
    () => validateSchema(raw),
    (err: unknown) => {
      assert.ok(
        err instanceof SchemaValidationError,
        `Expected SchemaValidationError, got ${String(err)}`
      );
      const sve = err as SchemaValidationError;
      if (expectedField !== undefined) {
        assert.equal(
          sve.field,
          expectedField,
          `Expected field "${expectedField}", got "${sve.field}"`
        );
      }
      return true;
    }
  );
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("validateSchema", () => {
  describe("valid schemas", () => {
    it("accepts a minimal valid schema and applies defaults", () => {
      const result = validateSchema(minimalSchema);
      assert.equal(result.version, "1.0");
      assert.equal(result.aggregation?.time_fallback_hours, 24);
      assert.equal(result.ranking?.similarity_weight, 0.8);
      assert.equal(result.ranking?.popularity_weight, 0.2);
      assert.equal(result.ranking?.time_decay_factor, 0.95);
    });

    it("accepts a full schema with all optional fields", () => {
      const full = {
        ...minimalSchema,
        features: {
          from_entity_table: "videos",
          mappings: [
            {
              name: "genre",
              type: "categorical",
              source: { mode: "column", column: "genre" },
            },
            {
              name: "tags",
              type: "multi_categorical",
              source: {
                mode: "join",
                join_table: "video_tags",
                entity_fk: "video_id",
                feature_fk: "tag_id",
                feature_table: "tags",
                feature_value_column: "name",
              },
            },
          ],
        },
        global_feedback: [
          {
            name: "likes",
            table: "video_likes",
            entity_fk: "video_id",
            aggregation: "count",
          },
        ],
        aggregation: {
          batch_thresholds: { view: 50 },
          time_fallback_hours: 12,
        },
        ranking: {
          similarity_weight: 0.7,
          popularity_weight: 0.3,
          time_decay_factor: 0.9,
        },
      };
      const result = validateSchema(full);
      assert.equal(result.aggregation?.time_fallback_hours, 12);
      assert.equal(result.ranking?.similarity_weight, 0.7);
    });

    it("preserves provided batch_thresholds and merges with defaults", () => {
      const schema = {
        ...minimalSchema,
        aggregation: { batch_thresholds: { view: 30 } },
      };
      const result = validateSchema(schema);
      assert.equal(result.aggregation?.batch_thresholds?.["view"], 30);
      assert.equal(result.aggregation?.time_fallback_hours, 24);
    });
  });

  describe("top-level required fields", () => {
    it("throws when schema is not an object", () => {
      invalidates("not an object");
      invalidates(null);
      invalidates(42);
    });

    it("throws when version is missing", () => {
      const { version: _, ...noVersion } = minimalSchema;
      invalidates(noVersion, "version");
    });

    it("throws when version is empty string", () => {
      invalidates({ ...minimalSchema, version: "" }, "version");
    });

    it("throws when connections is missing", () => {
      const { connections: _, ...noConn } = minimalSchema;
      invalidates(noConn, "connections");
    });
  });

  describe("connections.user / connections.entity", () => {
    it("throws when user.table is missing", () => {
      const schema = {
        ...minimalSchema,
        connections: {
          ...minimalSchema.connections,
          user: { id_column: "id" },
        },
      };
      invalidates(schema, "connections.user.table");
    });

    it("throws when entity.id_column is empty", () => {
      const schema = {
        ...minimalSchema,
        connections: {
          ...minimalSchema.connections,
          entity: { table: "videos", id_column: "" },
        },
      };
      invalidates(schema, "connections.entity.id_column");
    });
  });

  describe("connections.interactions", () => {
    it("throws when interactions is not an array", () => {
      const schema = {
        ...minimalSchema,
        connections: { ...minimalSchema.connections, interactions: "bad" },
      };
      invalidates(schema, "connections.interactions");
    });

    it("throws when interactions array is empty", () => {
      const schema = {
        ...minimalSchema,
        connections: { ...minimalSchema.connections, interactions: [] },
      };
      invalidates(schema, "connections.interactions");
    });

    it("throws on duplicate interaction names", () => {
      const schema = {
        ...minimalSchema,
        connections: {
          ...minimalSchema.connections,
          interactions: [minimalInteraction, minimalInteraction],
        },
      };
      // Zod refine() on the array reports the path at the array level, not the item
      invalidates(schema, "connections.interactions");
    });

    it("throws when base_weight is out of range", () => {
      const bad = { ...minimalInteraction, base_weight: 1.5 };
      const schema = {
        ...minimalSchema,
        connections: { ...minimalSchema.connections, interactions: [bad] },
      };
      invalidates(schema, "connections.interactions[0].base_weight");
    });

    it("throws when base_weight is negative", () => {
      const bad = { ...minimalInteraction, base_weight: -0.1 };
      const schema = {
        ...minimalSchema,
        connections: { ...minimalSchema.connections, interactions: [bad] },
      };
      invalidates(schema, "connections.interactions[0].base_weight");
    });

    it("throws when a required interaction field is missing", () => {
      const { entity_fk: _, ...bad } = minimalInteraction;
      const schema = {
        ...minimalSchema,
        connections: { ...minimalSchema.connections, interactions: [bad] },
      };
      invalidates(schema, "connections.interactions[0].entity_fk");
    });
  });

  describe("features (optional)", () => {
    it("throws when feature type is invalid", () => {
      const schema = {
        ...minimalSchema,
        features: {
          from_entity_table: "videos",
          mappings: [
            {
              name: "genre",
              type: "INVALID",
              source: { mode: "column", column: "genre" },
            },
          ],
        },
      };
      invalidates(schema, "features.mappings[0].type");
    });

    it("throws when column source is missing column field", () => {
      const schema = {
        ...minimalSchema,
        features: {
          from_entity_table: "videos",
          mappings: [
            {
              name: "genre",
              type: "categorical",
              source: { mode: "column", column: "" },
            },
          ],
        },
      };
      invalidates(schema, "features.mappings[0].source.column");
    });

    it("throws when join source is missing join_table", () => {
      const schema = {
        ...minimalSchema,
        features: {
          from_entity_table: "videos",
          mappings: [
            {
              name: "tags",
              type: "multi_categorical",
              source: {
                mode: "join",
                entity_fk: "video_id",
                feature_fk: "tag_id",
                feature_table: "tags",
                feature_value_column: "name",
                // join_table intentionally omitted
              },
            },
          ],
        },
      };
      invalidates(schema, "features.mappings[0].source.join_table");
    });

    it("throws when source mode is invalid", () => {
      const schema = {
        ...minimalSchema,
        features: {
          from_entity_table: "videos",
          mappings: [
            { name: "genre", type: "categorical", source: { mode: "unknown" } },
          ],
        },
      };
      invalidates(schema, "features.mappings[0].source.mode");
    });
  });

  describe("aggregation (optional)", () => {
    it("throws when batch_threshold value is not a positive integer", () => {
      const schema = {
        ...minimalSchema,
        aggregation: { batch_thresholds: { view: 0 } },
      };
      invalidates(schema, "aggregation.batch_thresholds.view");
    });

    it("throws when batch_threshold value is a float", () => {
      const schema = {
        ...minimalSchema,
        aggregation: { batch_thresholds: { view: 10.5 } },
      };
      invalidates(schema, "aggregation.batch_thresholds.view");
    });

    it("throws when time_fallback_hours is negative", () => {
      const schema = {
        ...minimalSchema,
        aggregation: { time_fallback_hours: -1 },
      };
      invalidates(schema, "aggregation.time_fallback_hours");
    });
  });

  describe("ranking (optional)", () => {
    it("throws when time_decay_factor > 1", () => {
      const schema = { ...minimalSchema, ranking: { time_decay_factor: 1.1 } };
      invalidates(schema, "ranking.time_decay_factor");
    });

    it("throws when time_decay_factor < 0", () => {
      const schema = { ...minimalSchema, ranking: { time_decay_factor: -0.1 } };
      invalidates(schema, "ranking.time_decay_factor");
    });

    it("does NOT throw when weights do not sum to 1 (warns only)", () => {
      const schema = {
        ...minimalSchema,
        ranking: { similarity_weight: 0.9, popularity_weight: 0.9 },
      };
      // Should not throw - just console.warn
      assert.doesNotThrow(() => validateSchema(schema));
    });
  });
});
