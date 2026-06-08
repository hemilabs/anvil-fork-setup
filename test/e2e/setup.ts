import { anvilFork } from "../../src/vitest.js";

export default anvilFork({
  chainId: 31337,
  forkUrl: "https://rpc.hemi.network/rpc",
});
