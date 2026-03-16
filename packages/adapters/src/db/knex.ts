import type { Knex } from "knex";
import type {
  StorageAdapter,
  Interaction,
  Entity,
  EntityStats,
  UserProfile,
  RecVectorSchema,
} from "@recvector/sdk";
import { DbAdapterError } from "@recvector/sdk";

// ---------------------------------------------------------------------------
// Table names for SDK-managed aggregate tables
// ---------------------------------------------------------------------------

const REC_USER_PROFILES = "rec_user_profiles";
const REC_ENTITY_STATS = "rec_entity_stats";

// ---------------------------------------------------------------------------
// Row types (raw DB rows before mapping to domain types)
// ---------------------------------------------------------------------------

interface UserProfileRow {
  user_id: string;
  embedding: string; // JSON-serialized number[]
  last_updated: string;
  version: string;
  interaction_count_since_update: number;
  accumulated_weight: number | null; // null for rows created before incremental mode
}

interface EntityStatsRow {
  entity_id: string;
  feedback_counts: string; // JSON-serialized Record<string, number>
  version: string;
}

// ---------------------------------------------------------------------------
// KnexStorageAdapter
// ---------------------------------------------------------------------------

export class KnexStorageAdapter implements StorageAdapter {
  constructor(
    private readonly db: Knex,
    private readonly schema: RecVectorSchema
  ) {}

  // -------------------------------------------------------------------------
  // Schema migration: create SDK-managed tables if they don't exist
  // -------------------------------------------------------------------------

  async initialize(): Promise<void> {
    try {
      const hasProfiles = await this.db.schema.hasTable(REC_USER_PROFILES);
      if (!hasProfiles) {
        await this.db.schema.createTable(REC_USER_PROFILES, (t) => {
          t.string("user_id").notNullable().primary();
          t.text("embedding").notNullable(); // JSON array
          t.timestamp("last_updated").notNullable();
          t.string("version").notNullable();
          t.integer("interaction_count_since_update")
            .notNullable()
            .defaultTo(0);
          t.float("accumulated_weight").nullable().defaultTo(null); // incremental mode only
        });
      }

      const hasStats = await this.db.schema.hasTable(REC_ENTITY_STATS);
      if (!hasStats) {
        await this.db.schema.createTable(REC_ENTITY_STATS, (t) => {
          t.string("entity_id").notNullable().primary();
          t.text("feedback_counts").notNullable().defaultTo("{}"); // JSON object
          t.string("version").notNullable();
        });
      }
    } catch (err) {
      throw new DbAdapterError(
        "Failed to initialize SDK aggregate tables",
        err
      );
    }
  }

  // -------------------------------------------------------------------------
  // StorageAdapter implementation
  // -------------------------------------------------------------------------

  async fetchUserInteractions(
    userId: string,
    since?: Date
  ): Promise<Interaction[]> {
    try {
      const interactions = this.schema.connections.interactions;
      const results: Interaction[] = [];

      for (const interaction of interactions) {
        let query = this.db(interaction.table)
          .select(
            `${interaction.entity_fk} as entity_id`,
            `${interaction.timestamp_column} as timestamp`
          )
          .where(interaction.user_fk, userId);

        if (since) {
          query = query.where(interaction.timestamp_column, ">=", since);
        }

        const rows = await query;
        for (const row of rows) {
          results.push({
            entityId: String(row.entity_id),
            type: interaction.name,
            timestamp: new Date(row.timestamp as string),
          });
        }
      }

      return results;
    } catch (err) {
      throw new DbAdapterError(
        `Failed to fetch interactions for user "${userId}"`,
        err
      );
    }
  }

  async fetchEntityById(entityId: string): Promise<Entity | null> {
    try {
      const { table, id_column } = this.schema.connections.entity;
      const row = await this.db(table).where(id_column, entityId).first();
      if (!row) return null;

      return {
        entityId,
        features: await this.extractFeatures(
          row as Record<string, unknown>,
          entityId
        ),
      };
    } catch (err) {
      throw new DbAdapterError(`Failed to fetch entity "${entityId}"`, err);
    }
  }

  async fetchEntitiesBatch(entityIds: string[]): Promise<Entity[]> {
    if (entityIds.length === 0) return [];
    try {
      const { table, id_column } = this.schema.connections.entity;
      const rows = await this.db(table).whereIn(id_column, entityIds);

      return Promise.all(
        (rows as Record<string, unknown>[]).map(async (row) => {
          const entityId = String(row[id_column]);
          return {
            entityId,
            features: await this.extractFeatures(row, entityId),
          };
        })
      );
    } catch (err) {
      throw new DbAdapterError("Failed to fetch entities batch", err);
    }
  }

  async fetchEntityStats(entityId: string): Promise<EntityStats | null> {
    try {
      const row = await this.db<EntityStatsRow>(REC_ENTITY_STATS)
        .where("entity_id", entityId)
        .first();
      if (!row) return null;

      return {
        entityId,
        feedbackCounts: JSON.parse(row.feedback_counts) as Record<
          string,
          number
        >,
      };
    } catch (err) {
      throw new DbAdapterError(
        `Failed to fetch stats for entity "${entityId}"`,
        err
      );
    }
  }

  async upsertUserProfile(profile: UserProfile): Promise<void> {
    try {
      const row: Record<string, unknown> = {
        user_id: profile.userId,
        embedding: JSON.stringify(profile.embedding),
        last_updated: profile.lastUpdated,
        version: profile.version,
        interaction_count_since_update: profile.interactionCountSinceUpdate,
        accumulated_weight: profile.accumulatedWeight ?? null,
      };

      await this.db(REC_USER_PROFILES)
        .insert(row)
        .onConflict("user_id")
        .merge();
    } catch (err) {
      throw new DbAdapterError(
        `Failed to upsert profile for user "${profile.userId}"`,
        err
      );
    }
  }

  async fetchUserProfile(userId: string): Promise<UserProfile | null> {
    try {
      const row = await this.db<UserProfileRow>(REC_USER_PROFILES)
        .where("user_id", userId)
        .first();
      if (!row) return null;

      return {
        userId: row.user_id,
        embedding: JSON.parse(row.embedding) as number[],
        lastUpdated: new Date(row.last_updated),
        version: row.version,
        interactionCountSinceUpdate: row.interaction_count_since_update,
        ...(row.accumulated_weight != null && {
          accumulatedWeight: row.accumulated_weight,
        }),
      };
    } catch (err) {
      throw new DbAdapterError(
        `Failed to fetch profile for user "${userId}"`,
        err
      );
    }
  }

  async incrementInteractionCounter(
    userId: string,
    interactionType: string
  ): Promise<number> {
    try {
      // Upsert profile row with incremented counter, returning new count.
      // Uses a read-modify-write within a transaction for correctness.
      return await this.db.transaction(async (trx) => {
        const existing = await trx<UserProfileRow>(REC_USER_PROFILES)
          .where("user_id", userId)
          .first();

        if (!existing) {
          // No profile yet - insert a stub row with count=1
          await trx(REC_USER_PROFILES).insert({
            user_id: userId,
            embedding: "[]",
            last_updated: new Date(),
            version: this.schema.version,
            interaction_count_since_update: 1,
          });
          return 1;
        }

        const newCount = existing.interaction_count_since_update + 1;
        await trx(REC_USER_PROFILES)
          .where("user_id", userId)
          .update({ interaction_count_since_update: newCount });
        return newCount;
      });
    } catch (err) {
      throw new DbAdapterError(
        `Failed to increment interaction counter for user "${userId}" (type: "${interactionType}")`,
        err
      );
    }
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  private async extractFeatures(
    entityRow: Record<string, unknown>,
    entityId: string
  ): Promise<Record<string, unknown>> {
    const features: Record<string, unknown> = {};
    const mappings = this.schema.features?.mappings ?? [];

    for (const mapping of mappings) {
      if (mapping.source.mode === "column") {
        features[mapping.name] = entityRow[mapping.source.column];
      } else {
        // Join source - fetch from linking table
        features[mapping.name] = await this.fetchJoinFeature(
          entityId,
          mapping.source
        );
      }
    }

    return features;
  }

  private async fetchJoinFeature(
    entityId: string,
    source: Extract<
      RecVectorSchema["features"],
      { mappings: unknown[] }
    >["mappings"][number]["source"] & { mode: "join" }
  ): Promise<string[]> {
    const rows = await this.db(source.join_table)
      .join(
        source.feature_table,
        `${source.join_table}.${source.feature_fk}`,
        `${source.feature_table}.${source.entity_fk}`
      )
      .where(`${source.join_table}.${source.entity_fk}`, entityId)
      .select(
        `${source.feature_table}.${source.feature_value_column} as value`
      );

    return (rows as { value: string }[]).map((r) => r.value);
  }
}
