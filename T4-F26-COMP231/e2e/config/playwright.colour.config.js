// Playwright configuration for US22 colour compatibility tests.
// Tests the outfit generation engine using a 30-item sample wardrobe.
//
// Run with:
// npm run test:colour

const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
    testDir: '..',
    testMatch: 'colourCompatibility.spec.js',
    timeout: 30_000,
    reporter: 'list',
    workers: 1
});