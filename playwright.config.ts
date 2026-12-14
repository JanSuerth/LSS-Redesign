import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests',
    testIgnore: 'extension/**',
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    retries: 0,
    workers: process.env.CI ? 2 : undefined,
    reporter: [['list'], ['html', { open: 'never' }]],
    use: {
        viewport: { width: 1280, height: 900 },
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        serviceWorkers: 'block',
        launchOptions: { timeout: 30000 },
    },
    projects: [
        { name: 'chromium', use: { browserName: 'chromium' } },
        // v2 focuses on Chromium (docs/RULES.md). Set PW_FIREFOX=1 to add Firefox.
        ...(process.env.PW_FIREFOX ? [{ name: 'firefox', use: { browserName: 'firefox' as const } }] : []),
    ],
});
