import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/test/**/*.test.ts"],
    // Twice the slowest pass seen on GitHub's runner, 59.6 seconds (0410). A test that passes its limit is not stopped: it goes on in the same
    // process beside its second try and the tests after it, which then pass theirs. So the limit is there for a test that hangs, and has room.
    testTimeout: 120_000,
  },
});
