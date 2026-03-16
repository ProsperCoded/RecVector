import { defineConfig } from "./packages/sdk";

export default defineConfig({
  db: {
    client: "postgresql",
    connection: process.env.DATABASE_URL,
  },
  schemaPath: "./rec_schema.json",
  vectorDb: {
    type: "chroma",
    url: process.env.CHROMA_URL ?? "http://localhost:8000",
    collection: "recvector",
  },
  embeddingModel: {
    provider: "gemini",
    model: "models/gemini-embedding-001",
    dimensions: 768,
    apiKey: process.env.GEMINI_API_KEY,
  },
  // embeddingModel: {
  //   provider: "huggingface",
  //   model: process.env.HF_MODEL ?? "BAAI/bge-small-en-v1.5",
  //   dimensions: 384,
  //   apiKey: process.env.HF_API_KEY,
  // },
  // embeddingModel: {
  //   provider: "openai",
  //   model: "text-embedding-3-small",
  //   dimensions: 1536,
  //   apiKey: process.env.OPENAI_API_KEY,
  // },
});
