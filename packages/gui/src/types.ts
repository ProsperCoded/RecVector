// Shared GUI types - mirrors the SDK schema shape without importing from the SDK package

export interface UserConnection {
  table: string;
  id_column: string;
}

export interface EntityConnection {
  table: string;
  id_column: string;
}

export interface InteractionConfig {
  name: string;
  table: string;
  user_fk: string;
  entity_fk: string;
  timestamp_column: string;
  base_weight: number;
}

export interface FeatureSource {
  mode: "column" | "join";
  column?: string;
  join_table?: string;
  entity_fk?: string;
  feature_fk?: string;
  feature_table?: string;
  feature_value_column?: string;
}

export interface FeatureMapping {
  name: string;
  type: "categorical" | "multi_categorical" | "numeric" | "text";
  source: FeatureSource;
}

export interface FeatureMappings {
  from_entity_table: string;
  mappings: FeatureMapping[];
}

export interface GlobalFeedbackConfig {
  name: string;
  table: string;
  entity_fk: string;
  aggregation: "count" | "sum" | "avg";
}

export interface AggregationConfig {
  batch_thresholds?: Record<string, number>;
  time_fallback_hours?: number;
  profile_update_strategy?: "full_recompute" | "incremental";
}

export interface RankingConfig {
  similarity_weight?: number;
  popularity_weight?: number;
  time_decay_factor?: number;
}

export interface RecVectorSchema {
  version: string;
  connections: {
    user: UserConnection;
    entity: EntityConnection;
    interactions: InteractionConfig[];
  };
  features?: FeatureMappings;
  global_feedback?: GlobalFeedbackConfig[];
  aggregation?: AggregationConfig;
  ranking?: RankingConfig;
}

export interface DbColumn {
  name: string;
  type: string;
}

export interface DbForeignKey {
  from_column: string;
  to_table: string;
  to_column: string;
}

export interface DbTable {
  name: string;
  columns: DbColumn[];
  foreign_keys: DbForeignKey[];
}

export interface IntrospectResult {
  tables: DbTable[];
}

export interface ValidationError {
  code: string;
  message: string;
  path: (string | number)[];
}
