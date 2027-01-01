import { defineConfig, devices } from '@playwright/test';

// Each worker has its own server, because the tests change the data and the clock.
const ports = [3100, 3101, 3102, 3103];

export default defineConfig({
  testDir: 'e2e',
  workers: ports.length,
  fullyParallel: true,
  timeout: 15_000,
  snapshotPathTemplate: 'e2e/screens/{arg}{ext}',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${ports[process.env.TEST_PARALLEL_INDEX ?? 0]}`,
    actionTimeout: 4_000,
  },
  webServer: ports.map((port) => ({
    command: `node e2e/server.js ${port}`,
    url: `http://localhost:${port}`,
  })),
});
