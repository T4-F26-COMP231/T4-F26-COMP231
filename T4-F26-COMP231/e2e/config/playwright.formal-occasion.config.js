// Playwright configuration for US25 formal occasion tests.
// Tests the outfit generation engine using a 24-item test wardrobe.
//
// Run with:
// npm run test:formal-occasion

const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
    testDir: '..',
    testMatch: 'formal-occasion.spec.js',
    timeout: 30_000,
    reporter: 'list',
    workers: 1
});