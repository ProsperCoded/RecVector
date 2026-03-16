#!/usr/bin/env node
import { program } from "commander";
import { findConfig } from "./find-config.js";
import { createServer } from "./server.js";
import { setupEngine } from "./setup-engine.js";

// ── studio ────────────────────────────────────────────────────────────────────

program
  .name("recvector")
  .command("studio")
  .description("Start the RecVector visual schema editor")
  .option("-p, --port <port>", "Port to listen on", "4242")
  .option("--no-open", "Do not open browser automatically")
  .action(async (opts: { port: string; open: boolean }) => {
    const config = await findConfig();
    const port = parseInt(opts.port, 10);
    const app = createServer(config);
    app.listen(port, async () => {
      console.log(`RecVector Studio → http://localhost:${port}`);
      if (opts.open) {
        const { default: open } = await import("open");
        await open(`http://localhost:${port}`);
      }
    });
  });

// ── bootstrap ─────────────────────────────────────────────────────────────────

program
  .command("bootstrap")
  .description(
    "Sync entities and/or build user profiles from existing interaction data"
  )
  .option("--entities-only", "Skip profile bootstrap, only sync entities")
  .option("--profiles-only", "Skip entity sync, only build user profiles")
  .option("--force", "Re-process already synced/profiled records")
  .option("--concurrency <n>", "Parallel workers (default 5)", "5")
  .option(
    "--batch-size <n>",
    "Rows per page for entity sync (default 100)",
    "100"
  )
  .action(
    async (opts: {
      entitiesOnly?: boolean;
      profilesOnly?: boolean;
      force?: boolean;
      concurrency: string;
      batchSize: string;
    }) => {
      const config = await findConfig();
      const concurrency = parseInt(opts.concurrency, 10);
      const batchSize = parseInt(opts.batchSize, 10);
      const force = opts.force ?? false;

      const { knexInstance, rec } = await setupEngine(config);

      const renderProgress = (
        label: string,
        done: number,
        total: number
      ): void => {
        const pct = total > 0 ? Math.round((done / total) * 100) : 100;
        process.stdout.write(`\r${label}: ${done}/${total} (${pct}%)`);
        if (done >= total) process.stdout.write("\n");
      };

      try {
        if (!opts.profilesOnly) {
          console.log("Syncing entities...");
          await (rec as { syncEntities(p: object): Promise<void> }).syncEntities({
            batchSize,
            concurrency,
            force,
            onProgress: (done: number, total: number) =>
              renderProgress("Entities", done, total),
          });
          console.log("Entity sync complete.");
        }

        if (!opts.entitiesOnly) {
          console.log("Bootstrapping user profiles...");
          await (
            rec as { bootstrapProfiles(p: object): Promise<void> }
          ).bootstrapProfiles({
            concurrency,
            force,
            onProgress: (done: number, total: number) =>
              renderProgress("Profiles", done, total),
          });
          console.log("Profile bootstrap complete.");
        }

        console.log("Bootstrap complete.");
      } catch (err) {
        process.stdout.write("\n"); // end any in-progress progress line
        console.error(
          "\nBootstrap failed:",
          err instanceof Error ? err.message : String(err)
        );
        if (err instanceof Error && err.stack) {
          console.error(err.stack);
        }
        process.exitCode = 1;
      } finally {
        await knexInstance.destroy();
      }
    }
  );

// ── reset ─────────────────────────────────────────────────────────────────────

program
  .command("reset")
  .description(
    "Wipe RecVector data - vector DB entities, SQL user profiles, or both"
  )
  .option(
    "--entities",
    "Delete all vectors from the vector DB (wipes entity embeddings)"
  )
  .option(
    "--profiles",
    "Truncate rec_user_profiles table (wipes computed user profiles)"
  )
  .option(
    "--all",
    "Wipe both entities and profiles (equivalent to --entities --profiles)"
  )
  .option(
    "--namespace <ns>",
    "Only reset a specific namespace (default: collection root)"
  )
  .option("--yes", "Skip confirmation prompt")
  .action(
    async (opts: {
      entities?: boolean;
      profiles?: boolean;
      all?: boolean;
      namespace?: string;
      yes?: boolean;
    }) => {
      const resetEntities = opts.all ?? opts.entities ?? false;
      const resetProfiles = opts.all ?? opts.profiles ?? false;

      if (!resetEntities && !resetProfiles) {
        console.error(
          "Specify at least one of --entities, --profiles, or --all"
        );
        process.exit(1);
      }

      if (!opts.yes) {
        const parts: string[] = [];
        if (resetEntities) parts.push("all entity vectors from the vector DB");
        if (resetProfiles) parts.push("all rows in rec_user_profiles");
        console.log(`This will permanently delete: ${parts.join(" and ")}.`);
        console.log(
          "Pass --yes to confirm, or re-run with --yes to skip this prompt."
        );
        process.exit(0);
      }

      const config = await findConfig();
      const { knexInstance, vectorDb } = await setupEngine(config);

      try {
        if (resetEntities) {
          process.stdout.write("Resetting vector DB...");
          await (
            vectorDb as { deleteAll(a?: { namespace?: string }): Promise<void> }
          ).deleteAll(
            opts.namespace ? { namespace: opts.namespace } : undefined
          );
          process.stdout.write(" done.\n");
        }

        if (resetProfiles) {
          process.stdout.write("Truncating rec_user_profiles...");
          // Use raw Knex to truncate - fastest way, no paging needed
          const db = knexInstance as unknown as {
            raw(sql: string): Promise<void>;
            destroy(): Promise<void>;
          };
          await db.raw("TRUNCATE TABLE rec_user_profiles");
          process.stdout.write(" done.\n");
        }
      } finally {
        await knexInstance.destroy();
      }

      console.log("Reset complete. Run `recvector bootstrap` to re-populate.");
    }
  );

program.parse();
