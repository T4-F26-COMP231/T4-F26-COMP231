// Browser acceptance tests for US36: waterproof items are suggested when rain or snow is forecast.
//
// Run with:
// npm run test:e2e:rainsnow
//
// The app is built with EXPO_PUBLIC_API_URL pointing to the local Playwright server,
// so the weather and wardrobe requests can be mocked without running the backend.

const { defineConfig } = require('@playwright/test');
const path = require('path');

const PORT = 8090;

module.exports = defineConfig({
    testDir: '..',
    testMatch: 'rain-snow-rule.spec.js',
    timeout: 30_000,
    reporter: 'list',
    workers: 1,

    use: {
        baseURL: `http://localhost:${PORT}`,
        channel: process.env.PW_CHANNEL || undefined,
    },

    webServer: {
        command: 'npx expo export --platform web --output-dir dist && node e2e/serve-dist.js',

        cwd: path.resolve(__dirname, '../..'),

        url: `http://localhost:${PORT}`,

        env: {
            PORT: String(PORT),
            EXPO_PUBLIC_API_URL: `http://localhost:${PORT}`,
        },

        timeout: 180_000,
        reuseExistingServer: false,
    },
});
