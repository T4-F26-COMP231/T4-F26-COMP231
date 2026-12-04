// US58 – As a Wardrobe Optimizer, I want to delete a saved outfit I no longer wear so that my
// saved list stays useful.
//
// TSK03 (#250): delete the outfit from the Outfits screen, after a confirmation popup.
// The outfit's items stay in the wardrobe.
// Uses the app's sample data (no API URL): "Weekend errands" (2) and "Monday office" (1).

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const outfitCard = (page, id) => page.getByTestId(`outfit-card-${id}`);
const confirmDialog = (page) => page.getByTestId('delete-outfit-confirm-dialog');

async function openOutfitAndTapDelete(page, id) {
  await outfitCard(page, id).tap();
  await expect(page.getByText('Edit outfit')).toBeVisible();
  await page.getByTestId('delete-outfit-button').tap();
  await expect(confirmDialog(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Outfits' }).tap();
  await expect(page.getByText('Saved outfits (2)')).toBeVisible();
});

test('Delete asks for confirmation first', async ({ page }) => {
  await openOutfitAndTapDelete(page, 2);

  await expect(confirmDialog(page)).toContainText('Delete outfit?');
  await expect(confirmDialog(page)).toContainText('"Weekend errands" will be removed from your saved outfits. Its items stay in your wardrobe.');
});

test('cancelling keeps the outfit', async ({ page }) => {
  await openOutfitAndTapDelete(page, 2);

  await page.getByTestId('cancel-delete-outfit-button').tap();

  await expect(confirmDialog(page)).toBeHidden();
  await expect(page.getByText('Edit outfit')).toBeVisible();
  await page.getByTestId('back-to-outfits-button').tap();
  await expect(outfitCard(page, 2)).toBeVisible();
  await expect(page.getByText('Saved outfits (2)')).toBeVisible();
});

test('confirming removes the outfit from the list', async ({ page }) => {
  await openOutfitAndTapDelete(page, 2);

  await page.getByTestId('confirm-delete-outfit-button').tap();

  await expect(page.getByTestId('outfit-deleted-status')).toHaveText('"Weekend errands" deleted.');
  await expect(outfitCard(page, 2)).toHaveCount(0);
  await expect(outfitCard(page, 1)).toBeVisible();
  await expect(page.getByText('Saved outfits (1)')).toBeVisible();
});

test('the deleted outfit stays deleted after a reload', async ({ page }) => {
  await openOutfitAndTapDelete(page, 2);
  await page.getByTestId('confirm-delete-outfit-button').tap();
  await expect(outfitCard(page, 2)).toHaveCount(0);

  await page.reload();
  await page.getByRole('tab', { name: 'Outfits' }).tap();

  await expect(page.getByText('Saved outfits (1)')).toBeVisible();
  await expect(outfitCard(page, 2)).toHaveCount(0);
});

test("the outfit's items stay in the wardrobe", async ({ page }) => {
  await openOutfitAndTapDelete(page, 2);
  await page.getByTestId('confirm-delete-outfit-button').tap();
  await expect(outfitCard(page, 2)).toHaveCount(0);

  // Weekend errands had the Grey crew-neck tee (2), Dark jeans (4) and White sneakers (6).
  await page.getByRole('tab', { name: 'Wardrobe' }).tap();
  for (const id of [2, 4, 6]) {
    await expect(page.getByTestId(`wardrobe-item-${id}`)).toBeVisible();
  }
});
