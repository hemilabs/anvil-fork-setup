import type {} from "vitest";
import type { TestProject } from "vitest/node";

import { startAnvilFork } from "./index.js";
import type { AnvilForkOptions } from "./index.js";

export type { AnvilForkOptions } from "./index.js";

declare module "vitest" {
  export interface ProvidedContext {
    anvilUrl: string;
  }
}

/**
 * Vitest `globalSetup` factory that starts an Anvil fork before tests and
 * stops it after. The fork URL is injected into tests via
 * `inject("anvilUrl")`. If Foundry is not installed, it will be installed
 * automatically.
 *
 * @example
 * ```ts
 * // test/e2e/setup.ts
 * import { anvilFork } from "@hemilabs/anvil-fork-setup/vitest";
 *
 * export default anvilFork({
 *   chainId: 43111,
 *   forkUrl: "https://rpc.hemi.network/rpc",
 * });
 * ```
 */
export const anvilFork = (options: AnvilForkOptions) =>
  async function ({ provide }: TestProject) {
    const handle = await startAnvilFork(options);
    provide("anvilUrl", handle.url);
    console.info("Anvil fork started successfully");
    return async function () {
      await handle.stop();
      console.info("Anvil fork stopped");
    };
  };
