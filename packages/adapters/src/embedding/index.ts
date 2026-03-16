export { OpenAIEmbeddingModel } from "./openai.js";
export { GeminiEmbeddingModel } from "./gemini.js";
export { HuggingFaceEmbeddingModel } from "./huggingface.js";

import type { EmbeddingModel, EmbeddingConfig } from "@recvector/sdk";
import { EmbeddingError } from "@recvector/sdk";
import { OpenAIEmbeddingModel } from "./openai.js";
import { GeminiEmbeddingModel } from "./gemini.js";
import { HuggingFaceEmbeddingModel } from "./huggingface.js";

/**
 * Factory that returns the correct EmbeddingModel implementation for a given config.
 * For provider: 'custom', pass an EmbeddingModel instance directly to createRecEngine()
 * instead of an EmbeddingConfig.
 */
export function createEmbeddingModel(config: EmbeddingConfig): EmbeddingModel {
  switch (config.provider) {
    case "openai": return new OpenAIEmbeddingModel(config);
    case "gemini": return new GeminiEmbeddingModel(config);
    case "huggingface": return new HuggingFaceEmbeddingModel(config);
    case "custom":
      throw new EmbeddingError(
        'provider: "custom" requires passing an EmbeddingModel instance directly to createRecEngine({ embeddingModel }) instead of an EmbeddingConfig object',
      );
    default:
      throw new EmbeddingError(`Unknown embedding provider: "${config.provider}"`);
  }
}
