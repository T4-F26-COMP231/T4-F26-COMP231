// US53 – As a Wardrobe Optimizer, I want to see how many times each item has been worn so
// that I know which pieces I rely on. TSK02: the worn-count list.
//
// Note: Sorted from least to most worn.
//
// Uses the app's sample data (no API URL): the White oxford shirt has been worn 3 times,
// Brown loafers, the Brown leather belt and the Waterproof watch never.

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Wardrobe' }).tap();
  await page.getByTestId('usage-button').tap();
  await expect(page.getByTestId('worn-count-screen')).toBeVisible();
});

test('each item shows how many times it has been worn', async ({ page }) => {
  await expect(page.getByText('Wardrobe usage')).toBeVisible();

  const shirt = page.getByTestId('worn-count-row-1');
  await expect(shirt).toContainText('White oxford shirt');
  await expect(shirt).toContainText('Top · White');
  await expect(page.getByTestId('worn-count-1')).toHaveText('3');
  await expect(shirt).toContainText('times');
  await expect(shirt).toContainText('Last worn');

  await expect(page.getByTestId('worn-count-2')).toHaveText('1');
  await expect(page.getByTestId('worn-count-row-2')).toContainText('time');
  await expect(page.getByTestId('worn-count-5')).toHaveText('Never worn');
  await expect(page.getByTestId('worn-count-row-5')).not.toContainText('Last worn');
});

test('the list goes from least to most worn', async ({ page }) => {
  const rows = page.locator('[data-testid^="worn-count-row-"]');
  await expect(rows).toHaveCount(8);

  const ids = await rows.evaluateAll((els) =>
    els.map((el) => Number(el.dataset.testid.replace('worn-count-row-', '')))
  );
  // Never worn (belt, loafers, watch by name), then 1, 3, 3 (chinos before shirt by name), 6, 7.
  expect(ids).toEqual([7, 5, 8, 2, 3, 1, 4, 6]);
});

test('going back returns to the wardrobe', async ({ page }) => {
  await page.getByTestId('usage-back-button').tap();

  await expect(page.getByTestId('worn-count-screen')).toHaveCount(0);
  await expect(page.getByText('My Wardrobe')).toBeVisible();
  await expect(page.getByTestId('usage-button')).toBeVisible();
});
