import { spawn } from "node:child_process";

import {
  checkPortAvailable,
  installFoundry,
  isAnvilInstalled,
  validateForkUrl,
  waitForAnvil,
} from "./internal.js";

/** Configuration for the Anvil fork instance. */
export interface AnvilForkOptions {
  /** Chain ID for the Anvil fork. */
  chainId: number;
  /** RPC URL to fork from (e.g. `"https://rpc.hemi.network/rpc"`). */
  forkUrl: string;
  /** Port for the Anvil instance. @defaultValue 8545 */
  port?: number;
}

/** Handle to a running Anvil fork. */
export interface AnvilForkHandle {
  /** URL where the Anvil fork is listening, e.g. `http://127.0.0.1:8545`. */
  url: string;
  /**
   * PID of the spawned `anvil` process. Use with `process.kill(pid)` to stop
   * the fork from a different process (e.g. Playwright teardown).
   */
  pid: number;
  /**
   * Stop the fork and wait until the process has exited. Safe to call
   * multiple times.
   */
  stop(): Promise<void>;
}

/**
 * Starts an Anvil fork and resolves once it is ready to serve RPC requests.
 * If Foundry is not installed, it will be installed automatically.
 *
 * Test-runner-agnostic: works in any Node context. For Vitest, prefer the
 * `globalSetup` factory exported from `@hemilabs/anvil-fork-setup/vitest`.
 *
 * @example
 * ```ts
 * import { startAnvilFork } from "@hemilabs/anvil-fork-setup";
 *
 * const { url, pid, stop } = await startAnvilFork({
 *   chainId: 43111,
 *   forkUrl: "https://rpc.hemi.network/rpc",
 * });
 * ```
 */
export async function startAnvilFork(
  options: AnvilForkOptions,
): Promise<AnvilForkHandle> {
  const { chainId, forkUrl, port = 8545 } = options;
  validateForkUrl(forkUrl);

  await checkPortAvailable(port);

  if (!isAnvilInstalled()) {
    installFoundry();
  }

  const child = spawn(
    "anvil",
    [
      "--fork-url",
      forkUrl,
      "--port",
      String(port),
      "--chain-id",
      String(chainId),
    ],
    { stdio: "ignore" },
  );
  // Don't let the child handle keep the parent's event loop alive; anvil
  // still survives if the parent exits without calling stop().
  child.unref();

  const startError = new Promise<never>(function (_resolve, reject) {
    child.once("error", (err) =>
      reject(new Error(`Failed to start anvil: ${err.message}`)),
    );
    child.once("exit", (code, signal) =>
      reject(
        new Error(
          `Anvil exited before becoming ready (code: ${code}, signal: ${signal})`,
        ),
      ),
    );
  });

  const url = `http://127.0.0.1:${port}`;
  const stop = () =>
    new Promise<void>(function (resolve) {
      if (
        child.pid === undefined ||
        child.exitCode !== null ||
        child.signalCode !== null
      ) {
        resolve();
        return;
      }
      // Keep the event loop alive until the child exits.
      child.ref();
      child.once("exit", () => resolve());
      child.kill();
    });
  try {
    await Promise.race([waitForAnvil(url), startError]);
  } catch (error) {
    await stop();
    throw error;
  } finally {
    child.removeAllListeners("error");
    child.removeAllListeners("exit");
  }

  // child.pid is always defined here: when spawn fails, the "error" event
  // rejects the race above before waitForAnvil can ever resolve.
  return { pid: child.pid!, stop, url };
}
