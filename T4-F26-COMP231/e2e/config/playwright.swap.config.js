// Browser acceptance tests for US28 item swapping.
//
// Run with:
// npm run test:e2e:swap
//
// The application uses mocked API responses without
// requiring the actual backend.

const { defineConfig } = require('@playwright/test');
const path = require('path');

const PORT = 8090;

module.exports = defineConfig({
    testDir: '..',
    testMatch: 'swap-item.spec.js',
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