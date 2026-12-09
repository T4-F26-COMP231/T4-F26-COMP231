// US62 – As a Wardrobe Optimizer, I want to rest an overused item for two weeks so that
// suggestions leave it out and rotate my wardrobe.
//
// TSK01 (#237): the Rest button on the edit screen. Resting an item leaves it out of outfit
// suggestions for 14 days.
// Uses the app's sample data (no API URL).

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

// Today is fixed so the rest-until date is known: Dec 2 + 14 days = Dec 16.
const TODAY = new Date('2026-12-02T10:00:00');

// The sample items have ids 1 to 7. White sneakers (6) and Brown loafers (5) are the footwear.
const itemCard = (page, id) => page.getByTestId(`wardrobe-item-${id}`);
const restButton = (page) => page.getByTestId('rest-item-button');
const restStatus = (page) => page.getByTestId('rest-status');

async function restItem(page, id) {
  await itemCard(page, id).tap();
  await restButton(page).tap();
  await expect(page.getByTestId('rest-confirm-dialog')).toBeVisible();
  await page.getByTestId('confirm-rest-button').tap();
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  await page.goto('/');
  await page.getByRole('tab', { name: 'Wardrobe' }).tap();
});

test('the edit screen has a Rest button, and the add-item form does not', async ({ page }) => {
  await itemCard(page, 6).tap();
  await expect(restButton(page)).toBeVisible();
  await expect(restButton(page)).toBeEnabled();
  await expect(restStatus(page)).toHaveText('Leave this item out of outfit suggestions for 2 weeks');

  await page.getByTestId('cancel-item-button').tap();
  await page.getByTestId('add-item-button').tap();
  await expect(page.getByText('Classify your item')).toBeVisible();
  await expect(restButton(page)).toHaveCount(0);
});

test('cancelling the confirmation does not rest the item', async ({ page }) => {
  await itemCard(page, 6).tap();
  await restButton(page).tap();
  await expect(page.getByTestId('rest-confirm-dialog')).toContainText('"White sneakers" will be left out of outfit suggestions for 2 weeks');

  await page.getByTestId('cancel-rest-button').tap();

  await expect(page.getByTestId('rest-confirm-dialog')).toBeHidden();
  await expect(restButton(page)).toBeEnabled();
  await expect(restStatus(page)).toHaveText('Leave this item out of outfit suggestions for 2 weeks');
});

test('resting an item shows when the rest ends, and the item is still resting when opened again', async ({ page }) => {
  await restItem(page, 6);

  await expect(page.getByText('"White sneakers" is resting until Dec 16, 2026.')).toBeVisible();
  await expect(restStatus(page)).toContainText('Resting until Dec 16, 2026.');
  await expect(restButton(page)).toBeDisabled();

  // It stays in the wardrobe (hidden as a short row, US62 TSK04), and is still resting after a reload.
  await page.reload();
  await page.getByRole('tab', { name: 'Wardrobe' }).tap();
  await expect(page.getByTestId('rested-item-6')).toBeVisible();
  await page.getByTestId('rested-item-6').getByText('White sneakers – resting until Dec 16, 2026').tap();
  await expect(restStatus(page)).toContainText('Resting until Dec 16, 2026.');
  await expect(restButton(page)).toBeDisabled();
});

test('a resting item is left out of the suggested outfits', async ({ page }) => {
  await restItem(page, 6);
  await expect(restButton(page)).toBeDisabled();

  await page.getByRole('tab', { name: 'Home' }).tap();
  for (let i = 0; i < 10; i += 1) {
    await page.getByTestId('replace-outfit-button').tap();
    await expect(page.getByText('Brown loafers')).toBeVisible();
    await expect(page.getByText('White sneakers')).toHaveCount(0);
  }
});

test('the item comes back to suggestions after 14 days', async ({ page }) => {
  await restItem(page, 6);
  await expect(restButton(page)).toBeDisabled();

  // Verify that the item remains resting before expiration.
  await page.clock.setFixedTime(new Date('2026-12-16T09:59:59'));
  await page.reload();
  await page.getByRole('tab', { name: 'Wardrobe' }).tap();

  await expect(itemCard(page, 6)).toHaveCount(0);
  await expect(page.getByTestId('rested-item-6')).toBeVisible();

  // Verify that the item returns after 14 days.
  await page.clock.setFixedTime(new Date('2026-12-16T10:00:01'));
  await page.reload();
  await page.getByRole('tab', { name: 'Wardrobe' }).tap();

  await expect(itemCard(page, 6)).toBeVisible();
  await expect(page.getByTestId('rested-item-6')).toHaveCount(0);

  await itemCard(page, 6).tap();
  await expect(restButton(page)).toBeEnabled();
  await expect(restStatus(page)).toHaveText('Leave this item out of outfit suggestions for 2 weeks');

  // Verify that the expired item returns to outfit suggestions.
  await page.getByRole('tab', { name: 'Home' }).tap();

  let sneakersSuggested = false;

  for (let i = 0; i < 10 && !sneakersSuggested; i += 1) {
    await page.getByTestId('replace-outfit-button').tap();
    sneakersSuggested =
      (await page.getByText('White sneakers').count()) > 0;
  }

  expect(sneakersSuggested).toBe(true);
});
