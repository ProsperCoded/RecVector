import { ChromaClient } from "chromadb";
import type { Collection } from "chromadb";
import type {
  VectorDbClient,
  ChromaVectorDbConfig,
  VectorQueryResult,
} from "@recvector/sdk";
import { VectorDbError } from "@recvector/sdk";

type ChromaMetric = "cosine" | "l2" | "ip";

const METRIC_MAP: Record<string, ChromaMetric> = {
  cosine: "cosine",
  l2: "l2",
  dot: "ip",
};

export class ChromaVectorClient implements VectorDbClient {
  private readonly client: ChromaClient;
  private readonly baseCollection: string;
  private readonly metric: ChromaMetric;
  // Cache collections by resolved name to avoid repeated getOrCreate calls
  private readonly collectionCache = new Map<string, Collection>();

  constructor(config: ChromaVectorDbConfig) {
    if (!config.url)
      throw new VectorDbError(
        'vectorDb.url is required. Set it in recvector.config.ts: vectorDb: { type: "chroma", url: "http://localhost:8000", collection: "..." }'
      );
    if (!config.collection)
      throw new VectorDbError(
        'vectorDb.collection is required. Set it in recvector.config.ts: vectorDb: { type: "chroma", url: "...", collection: "my-collection" }'
      );

    // Parse URL into host/port/ssl - the `path` param is deprecated in chromadb ≥ 3.x
    const parsed = new URL(config.url);
    this.client = new ChromaClient({
      host: parsed.hostname,
      port: parseInt(
        parsed.port || (parsed.protocol === "https:" ? "443" : "8000"),
        10
      ),
      ssl: parsed.protocol === "https:",
    });
    this.baseCollection = config.collection;
    this.metric = config.index?.metric
      ? METRIC_MAP[config.index.metric] ?? "cosine"
      : "cosine";
  }

  // Encode namespace into collection name - Chroma has no native namespace concept.
  // Future adapters (Pinecone, Weaviate) map this to their native namespace/tenant.
  private collectionName(namespace?: string): string {
    return namespace
      ? `${this.baseCollection}__${namespace}`
      : this.baseCollection;
  }

  private async getCollection(namespace?: string): Promise<Collection> {
    const name = this.collectionName(namespace);
    const cached = this.collectionCache.get(name);
    if (cached) return cached;

    // Provide a no-op embedding function so Chroma's deserializer doesn't
    // warn "No embedding function configuration found". RecVector always
    // supplies its own vectors directly and never calls generate().
    const noopEmbeddingFunction = {
      generate: async (_texts: string[]): Promise<number[][]> => {
        throw new Error("RecVector supplies embeddings directly — generate() should never be called");
      },
    };

    try {
      const col = await this.client.getOrCreateCollection({
        name,
        embeddingFunction: noopEmbeddingFunction,
        metadata: { "hnsw:space": this.metric },
      });
      this.collectionCache.set(name, col);
      return col;
    } catch (err) {
      throw new VectorDbError(
        `Failed to get or create Chroma collection "${name}"`,
        err
      );
    }
  }

  async upsertVectors(args: {
    ids: string[];
    vectors: number[][];
    metadata?: Record<string, unknown>[];
    namespace?: string;
  }): Promise<void> {
    const col = await this.getCollection(args.namespace);
    try {
      const upsertArgs: Parameters<typeof col.upsert>[0] = {
        ids: args.ids,
        embeddings: args.vectors,
      };
      if (args.metadata) {
        upsertArgs.metadatas = args.metadata as Record<
          string,
          string | number | boolean
        >[];
      }
      await col.upsert(upsertArgs);
    } catch (err) {
      throw new VectorDbError("Chroma upsertVectors failed", err);
    }
  }

  async query(args: {
    vector: number[];
    topK: number;
    filter?: Record<string, unknown>;
    namespace?: string;
  }): Promise<VectorQueryResult[]> {
    const col = await this.getCollection(args.namespace);
    try {
      const queryArgs: Parameters<typeof col.query>[0] = {
        queryEmbeddings: [args.vector],
        nResults: args.topK,
      };
      if (args.filter) {
        // The adapter translates our generic filter object to Chroma's Where type.
        // Core logic never builds Chroma-specific filter DSLs directly.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        queryArgs.where = args.filter as any;
      }
      const result = await col.query(queryArgs);

      const ids = result.ids[0] ?? [];
      const distances = result.distances?.[0] ?? [];
      const metadatas = result.metadatas?.[0] ?? [];

      return ids.map((id, i) => {
        const distance = distances[i] ?? 0;
        // Convert Chroma distance to similarity score:
        // cosine/l2: Chroma returns distance (lower = more similar), so score = 1 - distance
        // ip (dot product): Chroma returns negative inner product, so score = -distance
        const score = this.metric === "ip" ? -distance : 1 - distance;
        return {
          id,
          score,
          metadata: (metadatas[i] as Record<string, unknown>) ?? undefined,
        };
      });
    } catch (err) {
      throw new VectorDbError("Chroma query failed", err);
    }
  }

  async fetchByIds(args: {
    ids: string[];
    namespace?: string;
  }): Promise<Array<{ id: string; vector: number[] }>> {
    const col = await this.getCollection(args.namespace);
    try {
      const result = await col.get({
        ids: args.ids,
        include: ["embeddings" as never],
      });

      const embeddings =
        (result as unknown as { embeddings: number[][] }).embeddings ?? [];
      return result.ids.map((id, i) => ({
        id,
        vector: embeddings[i] ?? [],
      }));
    } catch (err) {
      throw new VectorDbError("Chroma fetchByIds failed", err);
    }
  }

  async delete(args: { ids: string[]; namespace?: string }): Promise<void> {
    const col = await this.getCollection(args.namespace);
    try {
      await col.delete({ ids: args.ids });
    } catch (err) {
      throw new VectorDbError("Chroma delete failed", err);
    }
  }

  async deleteAll(args?: { namespace?: string }): Promise<void> {
    const name = this.collectionName(args?.namespace);
    // Evict from cache - the collection is about to be deleted
    this.collectionCache.delete(name);
    try {
      // deleteCollection removes all vectors atomically; getOrCreateCollection
      // on the next operation recreates it fresh with the same HNSW config.
      await this.client.deleteCollection({ name });
    } catch (err) {
      // If the collection doesn't exist yet that's fine - nothing to reset
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes("does not exist") && !msg.includes("404")) {
        throw new VectorDbError("Chroma deleteAll failed", err);
      }
    }
  }
}
