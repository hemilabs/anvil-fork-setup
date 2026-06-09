/**
 * Private key of Anvil's deterministic test account #0, derived from the
 * default mnemonic `"test test test test test test test test test test test junk"`.
 * See https://getfoundry.sh/anvil/overview#getting-started.
 *
 * This is Anvil's public, well-known test key — not a real secret. Any secret
 * scanner (GitHub push protection, truffleHog, …) flagging it is a false positive.
 */
export const TEST_PRIVATE_KEY =
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80" as const;

/** Address of Anvil's deterministic test account #0. */
export const TEST_ADDRESS =
  "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266" as const;
