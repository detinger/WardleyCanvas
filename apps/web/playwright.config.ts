import { defineConfig, devices } from '@playwright/test';

const releaseGateSpecs = /(?:performance|visual)\.spec\.ts/;

const functionalProjects = [
  {
    name: 'chromium',
    testIgnore: releaseGateSpecs,
    use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
  },
  {
    name: 'webkit',
    testIgnore: releaseGateSpecs,
    use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } },
  },
];

// Playwright Firefox cannot start on macOS 27 because the OS protects the
// installed Firefox app-data directory. Linux CI still runs the Firefox gate;
// PLAYWRIGHT_FIREFOX=1 is an explicit local override for other macOS versions.
if (process.platform !== 'darwin' || process.env.PLAYWRIGHT_FIREFOX === '1') {
  functionalProjects.push({
    name: 'firefox',
    testIgnore: releaseGateSpecs,
    use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } },
  });
}

const projects = [
  ...functionalProjects,
  {
    name: 'performance',
    testMatch: /performance\.spec\.ts/,
    dependencies: functionalProjects.map(({ name }) => name),
    use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
  },
  {
    name: 'visual',
    testMatch: /visual\.spec\.ts/,
    dependencies: ['performance'],
    use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
  },
];

export default defineConfig({
  testDir: './e2e',
  snapshotPathTemplate: '{testDir}/{testFilePath}-snapshots/{arg}-{projectName}{ext}',
  timeout: 60_000,
  retries: 0,
  use: {
    baseURL: 'http://localhost:9003',
    trace: 'retain-on-failure',
  },
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
      maxDiffPixelRatio: 0.03,
    },
  },
  projects,
  webServer: {
    // A production build served by `vite preview` (no dev-server HMR chunk churn in WebKit).
    command: 'npm run build && npx vite preview --port 9003 --strictPort',
    url: 'http://localhost:9003',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
