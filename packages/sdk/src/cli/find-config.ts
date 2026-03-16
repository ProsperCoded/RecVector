import { findUp } from "find-up";
import { createJiti } from "jiti";
import type { RecVectorConfig } from "../config.js";

export async function findConfig(): Promise<RecVectorConfig> {
  const configPath = await findUp([
    "recvector.config.ts",
    "recvector.config.js",
  ]);
  if (!configPath)
    throw new Error(
      "No recvector.config.ts found. Run from your project root."
    );
  const jiti = createJiti("");
  const mod = (await jiti.import(configPath)) as { default: RecVectorConfig };
  return mod.default;
}
