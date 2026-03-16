import type {
  VectorDbClient,
  VectorDbConfig,
  EmbeddingModel,
  EmbeddingConfig,
} from "./types.js";

export interface RecVectorConfig {
  db: {
    client: "postgresql" | "mysql2" | "sqlite3" | "better-sqlite3";
    connection: string | Record<string, unknown>;
  };
  schemaPath: string;
  port?: number;
  /**
   * Vector DB config - plain object, no class instantiation needed.
   *
   * @example
   * vectorDb: { type: 'chroma', url: 'http://localhost:8000', collection: 'my-app' }
   */
  vectorDb?: VectorDbConfig | VectorDbClient;
  /**
   * Embedding model config - plain object, no class instantiation needed.
   *
   * @example
   * embeddingModel: { provider: 'gemini', model: 'models/gemini-embedding-001', apiKey: process.env.GEMINI_API_KEY }
   * embeddingModel: { provider: 'openai', model: 'text-embedding-3-small', apiKey: process.env.OPENAI_API_KEY }
   */
  embeddingModel?: EmbeddingConfig | EmbeddingModel;
}

export function defineConfig(config: RecVectorConfig): RecVectorConfig {
  return config;
}
