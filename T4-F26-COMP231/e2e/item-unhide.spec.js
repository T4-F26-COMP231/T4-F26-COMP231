// US62 – As a Wardrobe Optimizer, I want to rest an overused item for two weeks so that
// suggestions leave it out and rotate my wardrobe.
//
// TSK04 (#240): unhide a resting item. A resting item is hidden in the Wardrobe list (a short
// "resting until" row). Show, or End rest now on the edit screen, ends the rest early: the item
// is back in the wardrobe and in outfit suggestions.
// Uses the app's sample data (no API URL).

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

// Today is fixed so the rest-until date is known: Dec 4 + 14 days = Dec 18.
const TODAY = new Date('2026-12-04T10:00:00');

// The sample items have ids 1 to 7. White sneakers (6) and Brown loafers (5) are the footwear.
const itemCard = (page, id) => page.getByTestId(`wardrobe-item-${id}`);
const restedRow = (page, id) => page.getByTestId(`rested-item-${id}`);
const showButton = (page, id) => page.getByTestId(`show-item-button-${id}`);

async function restSneakers(page) {
  await itemCard(page, 6).tap();
  await page.getByTestId('rest-item-button').tap();
  await page.getByTestId('confirm-rest-button').tap();
  await expect(page.getByTestId('rest-item-button')).toBeDisabled();
}

async function backToWardrobe(page) {
  await page.getByTestId('cancel-item-button').tap();
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  await page.goto('/');
  await page.getByRole('tab', { name: 'Wardrobe' }).tap();
});

test('a resting item is hidden in the wardrobe list', async ({ page }) => {
  await restSneakers(page);
  await backToWardrobe(page);

  await expect(itemCard(page, 6)).toHaveCount(0);
  await expect(restedRow(page, 6)).toHaveText(/White sneakers – resting until Dec 18, 2026/);
  await expect(showButton(page, 6)).toBeVisible();
  // The other items are not hidden.
  await expect(itemCard(page, 5)).toBeVisible();
});

test('Show unhides the item in the wardrobe list', async ({ page }) => {
  await restSneakers(page);
  await backToWardrobe(page);

  await showButton(page, 6).tap();

  await expect(page.getByText('"White sneakers" is back in your wardrobe and outfit suggestions.')).toBeVisible();
  await expect(restedRow(page, 6)).toHaveCount(0);
  await expect(itemCard(page, 6)).toBeVisible();
});

test('the unhidden item is no longer resting', async ({ page }) => {
  await restSneakers(page);
  await backToWardrobe(page);
  await showButton(page, 6).tap();
  await expect(itemCard(page, 6)).toBeVisible();

  // Still unhidden after a reload, and it can be rested again.
  await page.reload();
  await page.getByRole('tab', { name: 'Wardrobe' }).tap();
  await itemCard(page, 6).tap();
  await expect(page.getByTestId('rest-item-button')).toBeEnabled();
  await expect(page.getByTestId('rest-status')).toHaveText('Leave this item out of outfit suggestions for 2 weeks');
  await expect(page.getByTestId('end-rest-button')).toHaveCount(0);
});

test('End rest now on the edit screen unhides the item', async ({ page }) => {
  await restSneakers(page);

  await page.getByTestId('end-rest-button').tap();

  await expect(page.getByText('"White sneakers" is back in your wardrobe and outfit suggestions.')).toBeVisible();
  await expect(page.getByTestId('rest-item-button')).toBeEnabled();
  await expect(page.getByTestId('end-rest-button')).toHaveCount(0);
  await backToWardrobe(page);
  await expect(itemCard(page, 6)).toBeVisible();
});

test('a hidden item can still be opened from its row', async ({ page }) => {
  await restSneakers(page);
  await backToWardrobe(page);

  await restedRow(page, 6).getByText(/White sneakers/).tap();

  await expect(page.getByTestId('rest-status')).toContainText('Resting until Dec 18, 2026.');
  await expect(page.getByTestId('end-rest-button')).toBeVisible();
});

test('the unhidden item is back in the suggested outfits', async ({ page }) => {
  await restSneakers(page);
  await backToWardrobe(page);
  await showButton(page, 6).tap();
  await expect(itemCard(page, 6)).toBeVisible();

  await page.getByRole('tab', { name: 'Home' }).tap();
  let sneakersSuggested = false;
  for (let i = 0; i < 10 && !sneakersSuggested; i += 1) {
    await page.getByTestId('replace-outfit-button').tap();
    sneakersSuggested = (await page.getByText('White sneakers').count()) > 0;
  }
  expect(sneakersSuggested).toBe(true);
});
