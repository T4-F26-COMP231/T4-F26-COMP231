const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test.describe('Saved outfit edit screen', () => {
  test('opens a selected outfit and leaves Delete unconnected', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: 'Outfits' }).tap();

    await page.getByTestId('outfit-card-2').tap();
    await expect(page.getByText('Edit outfit')).toBeVisible();
    await expect(page.getByText('Weekend errands')).toBeVisible();
    await expect(page.getByTestId('delete-outfit-button')).toBeVisible();

    await page.getByTestId('delete-outfit-button').tap();
    await expect(page.getByText('Edit outfit')).toBeVisible();

    await page.getByTestId('back-to-outfits-button').tap();
    await expect(page.getByTestId('outfit-card-2')).toBeVisible();
  });
});
