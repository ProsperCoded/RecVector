import { RecVectorSchemaZod, type RecVectorSchema } from "./schema.js";
import { SchemaValidationError } from "../types.js";
import { applyDefaults } from "./defaults.js";

/**
 * Validates a raw (unknown) value against the RecVector schema rules.
 * Throws SchemaValidationError with a dot-path field reference on failure.
 * Returns the schema with defaults applied on success.
 */
export function validateSchema(raw: unknown): RecVectorSchema {
  const result = RecVectorSchemaZod.safeParse(raw);

  if (!result.success) {
    const issue = result.error.issues[0];
    if (!issue) throw new SchemaValidationError("Invalid schema");

    // Zod uses numeric path segments for array indices (e.g. ["interactions", 0, "name"]).
    // Convert to bracket notation: "interactions.0.name" → "interactions[0].name"
    const field = issue.path.reduce<string>((acc, segment) => {
      if (typeof segment === "number") return `${acc}[${segment}]`;
      return acc ? `${acc}.${String(segment)}` : String(segment);
    }, "");

    throw new SchemaValidationError(issue.message, field);
  }

  const schema = result.data;

  // Warn (not error) when similarity + popularity weights don't sum to ~1
  const sim = schema.ranking?.similarity_weight;
  const pop = schema.ranking?.popularity_weight;
  if (
    typeof sim === "number" &&
    typeof pop === "number" &&
    Math.abs(sim + pop - 1.0) > 0.05
  ) {
    console.warn(
      `[recvector] Warning: ranking.similarity_weight (${sim}) + ranking.popularity_weight (${pop}) = ${(
        sim + pop
      ).toFixed(3)}, expected ~1.0`
    );
  }

  return applyDefaults(schema);
}
