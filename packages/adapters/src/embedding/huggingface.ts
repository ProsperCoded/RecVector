import type { EmbeddingModel, EmbeddingConfig } from "@recvector/sdk";
import { EmbeddingError } from "@recvector/sdk";

const DEFAULT_BASE_URL = "https://api-inference.huggingface.co";

export class HuggingFaceEmbeddingModel implements EmbeddingModel {
  private readonly apiKey: string | undefined;
  private readonly model: string;
  private readonly baseUrl: string;

  constructor(config: EmbeddingConfig & { baseUrl?: string }) {
    this.apiKey = config.apiKey ?? "";
    this.model = config.model;
    this.baseUrl = config.baseUrl ?? DEFAULT_BASE_URL;
  }

  async embed(text: string): Promise<number[]> {
    const results = await this.embedBatch([text]);
    return results[0] ?? [];
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    if (!this.apiKey)
      throw new EmbeddingError(
        "HuggingFace API key is not set. Add `apiKey` to your embeddingModel config in recvector.config.ts"
      );
    const url = `${this.baseUrl}/models/${this.model}`;
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inputs: texts }),
      });
    } catch (err) {
      throw new EmbeddingError("HuggingFace fetch failed", err);
    }

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new EmbeddingError(`HuggingFace API error ${res.status}: ${body}`);
    }

    const json = await res.json();

    // The inference API returns either:
    //   number[][]  - batch of embeddings (one per input)
    //   number[]    - single embedding (when inputs is a single string)
    // Normalise to always return number[][]
    if (Array.isArray(json) && json.length > 0 && typeof json[0] === "number") {
      return [json as number[]];
    }
    return json as number[][];
  }
}
