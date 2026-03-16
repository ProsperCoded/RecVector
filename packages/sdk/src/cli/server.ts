import express from "express";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import knex from "knex";
import type { RecVectorConfig } from "../config.js";
import { RecVectorSchemaZod } from "../schema/schema.js";

export function createServer(config: RecVectorConfig): express.Express {
  const app = express();
  app.use(express.json());

  // Serve pre-built GUI (two levels up from dist/cli/ → package root/client/)
  const clientDir = join(
    dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
    "client"
  );
  app.use(express.static(clientDir));

  // POST /introspect - DB schema discovery
  app.post("/introspect", async (_req, res) => {
    let db: ReturnType<typeof knex> | undefined;
    try {
      db = knex({
        client: config.db.client,
        connection: config.db.connection as string,
      });

      // Run all 3 queries in parallel against pg_catalog (much faster than information_schema views)
      const [rawTables, rawColumns, rawFks] = await Promise.all([
        // 1. Tables - pg_class + pg_namespace, skips system tables
        db.raw<{ rows: { table_name: string }[] }>(`
          SELECT c.relname AS table_name
          FROM pg_class c
          JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname = 'public'
            AND c.relkind = 'r'
          ORDER BY c.relname
        `),

        // 2. Columns - pg_attribute, skips dropped/system columns
        db.raw<{
          rows: {
            table_name: string;
            column_name: string;
            data_type: string;
          }[];
        }>(`
          SELECT c.relname AS table_name,
                 a.attname AS column_name,
                 pg_catalog.format_type(a.atttypid, a.atttypmod) AS data_type
          FROM pg_attribute a
          JOIN pg_class c ON c.oid = a.attrelid
          JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname = 'public'
            AND c.relkind = 'r'
            AND a.attnum > 0
            AND NOT a.attisdropped
          ORDER BY c.relname, a.attnum
        `),

        // 3. Foreign keys - pg_constraint, single scan, no view overhead
        db.raw<{
          rows: {
            from_table: string;
            from_column: string;
            to_table: string;
            to_column: string;
          }[];
        }>(`
          SELECT
            c.relname   AS from_table,
            a.attname   AS from_column,
            cf.relname  AS to_table,
            af.attname  AS to_column
          FROM pg_constraint con
          JOIN pg_class c   ON c.oid  = con.conrelid
          JOIN pg_class cf  ON cf.oid = con.confrelid
          JOIN pg_namespace n ON n.oid = c.relnamespace
          JOIN pg_attribute a  ON a.attrelid = con.conrelid  AND a.attnum  = ANY(con.conkey)
          JOIN pg_attribute af ON af.attrelid = con.confrelid AND af.attnum = ANY(con.confkey)
          WHERE con.contype = 'f'
            AND n.nspname = 'public'
          ORDER BY c.relname
        `),
      ]);

      type ColRow = {
        table_name: string;
        column_name: string;
        data_type: string;
      };
      type FkRow = {
        from_table: string;
        from_column: string;
        to_table: string;
        to_column: string;
      };

      const colsByTable = new Map<
        string,
        Array<{ name: string; type: string }>
      >();
      for (const r of rawColumns.rows as ColRow[]) {
        if (!colsByTable.has(r.table_name)) colsByTable.set(r.table_name, []);
        colsByTable
          .get(r.table_name)!
          .push({ name: r.column_name, type: r.data_type });
      }

      const fksByTable = new Map<
        string,
        Array<{ from_column: string; to_table: string; to_column: string }>
      >();
      for (const r of rawFks.rows as FkRow[]) {
        if (!fksByTable.has(r.from_table)) fksByTable.set(r.from_table, []);
        fksByTable.get(r.from_table)!.push({
          from_column: r.from_column,
          to_table: r.to_table,
          to_column: r.to_column,
        });
      }

      const tables = (rawTables.rows as { table_name: string }[])
        .map((r) => ({
          name: r.table_name,
          columns: colsByTable.get(r.table_name) ?? [],
          foreign_keys: fksByTable.get(r.table_name) ?? [],
        }))
        .filter((t) => t.name);

      await db.destroy();
      res.json({ tables });
    } catch (err) {
      await db?.destroy().catch(() => {});
      if (!res.headersSent) res.status(500).json({ error: String(err) });
    }
  });

  // GET /schema
  app.get("/schema", async (_req, res) => {
    try {
      const raw = await readFile(config.schemaPath, "utf-8");
      res.json(JSON.parse(raw));
    } catch {
      res.json(null); // no schema yet
    }
  });

  // POST /schema
  app.post("/schema", async (req, res) => {
    const body: unknown = req.body;
    await writeFile(config.schemaPath, JSON.stringify(body, null, 2));
    res.json({ ok: true });
  });

  // POST /validate
  app.post("/validate", (req, res) => {
    const result = RecVectorSchemaZod.safeParse(req.body as unknown);
    if (result.success) {
      res.json({ valid: true });
    } else {
      res.status(422).json({ valid: false, errors: result.error.issues });
    }
  });

  // POST /bootstrap - run syncEntities and/or bootstrapProfiles
  app.post("/bootstrap", async (req, res) => {
    const body = req.body as {
      entitiesOnly?: boolean;
      profilesOnly?: boolean;
      force?: boolean;
      concurrency?: number;
      batchSize?: number;
    };

    // Load schema from disk
    let schema;
    try {
      const raw = await readFile(config.schemaPath, "utf-8");
      const { validateSchema } = await import("../schema/validate.js");
      schema = validateSchema(JSON.parse(raw));
    } catch (err) {
      res.status(400).json({ error: `Failed to load schema: ${String(err)}` });
      return;
    }

    if (!config.vectorDb || !config.embeddingModel) {
      res.status(400).json({
        error:
          "vectorDb and embeddingModel must be set in recvector.config.ts to use bootstrap",
      });
      return;
    }

    // Use Function constructor so TS doesn't try to resolve @recvector/adapters at compile time
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const dynamicImport = new Function("s", "return import(s)") as (
      s: string
    ) => Promise<Record<string, unknown>>;

    let adapters: Record<string, unknown>;
    try {
      adapters = await dynamicImport("@recvector/adapters");
    } catch {
      res
        .status(500)
        .json({
          error:
            "@recvector/adapters is not installed. Run: pnpm add @recvector/adapters",
        });
      return;
    }

    const { KnexStorageAdapter, ChromaVectorClient, createEmbeddingModel } =
      adapters as Record<string, new (...a: unknown[]) => unknown>;

    const db = knex({
      client: config.db.client,
      connection: config.db.connection as string,
    });
    const storage = new (KnexStorageAdapter as new (...a: unknown[]) => {
      initialize(): Promise<void>;
    })(db, schema);
    await storage.initialize();

    const vectorDb =
      "upsertVectors" in (config.vectorDb as object)
        ? config.vectorDb
        : new (ChromaVectorClient as new (...a: unknown[]) => unknown)(
            config.vectorDb
          );

    const embeddingModel =
      "embed" in (config.embeddingModel as object)
        ? config.embeddingModel
        : (createEmbeddingModel as unknown as (c: unknown) => unknown)(
            config.embeddingModel
          );

    const { createRecEngine } = await import("../engine/create.js");
    const rec = await createRecEngine({
      db: storage,
      rawDb: db,
      schema,
      vectorDb: vectorDb as import("../types.js").VectorDbConfig,
      embeddingModel: embeddingModel as import("../types.js").EmbeddingModel,
    });

    const concurrency = body.concurrency ?? 5;
    const batchSize = body.batchSize ?? 100;
    const force = body.force ?? false;

    const progress: {
      entities?: { done: number; total: number };
      profiles?: { done: number; total: number };
    } = {};

    try {
      if (!body.profilesOnly) {
        await rec.syncEntities({
          batchSize,
          concurrency,
          force,
          onProgress: (done, total) => {
            progress.entities = { done, total };
          },
        });
      }
      if (!body.entitiesOnly) {
        await rec.bootstrapProfiles({
          concurrency,
          force,
          onProgress: (done, total) => {
            progress.profiles = { done, total };
          },
        });
      }
      await db.destroy();
      res.json({ ok: true, progress });
    } catch (err) {
      await db.destroy().catch(() => {});
      res.status(500).json({ error: String(err) });
    }
  });

  // SPA fallback - must be last (Express v5 requires named wildcard)
  app.get("/{*path}", (_req, res) => {
    res.sendFile("index.html", { root: clientDir });
  });

  return app;
}
