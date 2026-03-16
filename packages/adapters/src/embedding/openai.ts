import OpenAI from "openai";
import type { EmbeddingModel, EmbeddingConfig } from "@recvector/sdk";
import { EmbeddingError } from "@recvector/sdk";

export class OpenAIEmbeddingModel implements EmbeddingModel {
  private readonly client: OpenAI | null;
  private readonly apiKey: string | undefined;
  private readonly model: string;

  constructor(config: EmbeddingConfig) {
    this.apiKey = config.apiKey;
    this.model = config.model;
    this.client = config.apiKey ? new OpenAI({ apiKey: config.apiKey }) : null;
  }

  private getClient(): OpenAI {
    if (this.client) return this.client;
    throw new EmbeddingError(
      "OpenAI API key is not set. Add `apiKey` to your embeddingModel config in recvector.config.ts"
    );
  }

  async embed(text: string): Promise<number[]> {
    const results = await this.embedBatch([text]);
    return results[0] ?? [];
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    try {
      const response = await this.getClient().embeddings.create({ model: this.model, input: texts });
      return response.data.map((item) => item.embedding);
    } catch (err) {
      throw new EmbeddingError("OpenAI embeddings.create failed", err);
    }
  }
}
