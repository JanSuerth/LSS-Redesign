import { defineConfig } from '@playwright/test';

// Separate suite that loads the real Tampermonkey extension. Run `npm run extension:setup` first.
export default defineConfig({
    testDir: './tests/extension',
    // The fixture suite clears test-results on startup, including any nested traces.
    outputDir: './.local/extension-results',
    retries: 0,
    workers: 1,
    reporter: [['list']],
    timeout: 60000,
    expect: { timeout: 15000 },
    use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' },
});
