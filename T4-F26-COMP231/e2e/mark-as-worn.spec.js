// US43 – As a Regular User, I want to mark today's outfit as worn so that my clothing usage stays up to date.
// TSK03 – Tests
// The sample "Weekend errands" outfit contains the Grey crew-neck tee (2), Dark jeans (4)
// and White sneakers (6). With no API URL configured, marking them updates sample wear counts.

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test('marking a saved outfit as worn updates each item usage count', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Outfits' }).tap();
  await expect(page.getByText('Saved outfits (2)')).toBeVisible();

  await page.getByTestId('outfit-card-2').tap();
  await expect(page.getByText('Edit outfit')).toBeVisible();

  const successDialog = page.waitForEvent('dialog').then(async (dialog) => {
    expect(dialog.message()).toBe('Outfit successfully marked as worn.');
    await dialog.accept();
  });
  await Promise.all([
    page.getByTestId('mark-outfit-worn-button').tap(),
    successDialog,
  ]);

  await page.getByRole('tab', { name: 'Wardrobe' }).tap();
  await page.getByTestId('usage-button').tap();
  await expect(page.getByTestId('worn-count-screen')).toBeVisible();

  // The initial sample counts are 1, 6 and 7 respectively.
  await expect(page.getByTestId('worn-count-2')).toHaveText('2');
  await expect(page.getByTestId('worn-count-4')).toHaveText('7');
  await expect(page.getByTestId('worn-count-6')).toHaveText('8');
});
