import { GoogleGenAI } from "@google/genai";
import type { EmbeddingModel, EmbeddingConfig } from "@recvector/sdk";
import { EmbeddingError } from "@recvector/sdk";

export class GeminiEmbeddingModel implements EmbeddingModel {
  private readonly ai: GoogleGenAI | null;
  private readonly apiKey: string | undefined;
  private readonly model: string;

  constructor(config: EmbeddingConfig) {
    this.apiKey = config.apiKey;
    this.model = config.model;
    // Defer client creation to first use - apiKey may come from env at runtime
    this.ai = config.apiKey ? new GoogleGenAI({ apiKey: config.apiKey }) : null;
  }

  private getClient(): GoogleGenAI {
    if (this.ai) return this.ai;
    if (!this.apiKey) {
      throw new EmbeddingError(
        "Gemini API key is not set. Add `apiKey` to your embeddingModel config in recvector.config.ts"
      );
    }
    return new GoogleGenAI({ apiKey: this.apiKey });
  }

  async embed(text: string, retries = 4): Promise<number[]> {
    try {
      const response = await this.getClient().models.embedContent({
        model: this.model,
        contents: text,
      });
      const values = response.embeddings?.[0]?.values;
      if (!values)
        throw new EmbeddingError(
          "Gemini embedContent returned no embedding values"
        );
      return values;
    } catch (err) {
      if (err instanceof EmbeddingError) throw err;
      const status =
        (err as { status?: number }).status ?? (err as { code?: number }).code;
      if (status === 429 && retries > 0) {
        console.warn("Gemini rate limit reached. Retrying...");
        const retryMatch = String(err).match(/retry[^\d]*(\d+)s/i);
        const waitMs = retryMatch
          ? (parseInt(retryMatch[1]!, 10) + 2) * 1000
          : Math.min(2 ** (4 - retries) * 5000, 60000) + Math.random() * 1000;
        await new Promise((r) => setTimeout(r, waitMs));
        return this.embed(text, retries - 1);
      }
      throw new EmbeddingError("Gemini embedContent failed", err);
    }
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    // Gemini free tier: 100 req/min. Run sequentially within each batch so
    // the concurrency throttle in syncEntities is the only parallelism knob.
    const results: number[][] = [];
    for (const t of texts) {
      results.push(await this.embed(t));
    }
    return results;
  }
}
