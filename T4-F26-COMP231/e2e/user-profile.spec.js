// US79 – As a User Admin, I want to be able to view a user's profile.
//
// Acceptance test (Test 1): Click on a username in the directory.
// Expected outcome: Detailed profile information loads on screen.
// Note: Read-only profile inspection.
//
// Uses the app's sample data (no API URL), which matches the API's sample users.

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Users' }).tap();
});

test('clicking a username in the directory loads their detailed profile', async ({ page }) => {
  await page.getByText('Alex Morgan', { exact: true }).tap();

  await expect(page.getByText('User profile')).toBeVisible();
  const summary = page.getByTestId('profile-summary');
  await expect(summary).toContainText('Alex Morgan');
  await expect(summary).toContainText('alex@example.com');
  await expect(summary).toContainText('User');

  // Detailed information, not just what the directory row already shows.
  await expect(page.getByText('Member since')).toBeVisible();
  await expect(page.getByTestId('profile-total-items')).toContainText('7');
  await expect(page.getByTestId('profile-saved-outfits')).toContainText('2');
  await expect(page.getByText('Preferred styles')).toBeVisible();
  await expect(page.getByText('No staff permissions')).toBeVisible();
});

test("a staff member's profile shows their role and permissions", async ({ page }) => {
  await page.getByText('Sam Lee', { exact: true }).tap();

  await expect(page.getByTestId('profile-summary')).toContainText('Support');
  await expect(page.getByText('• View support tickets')).toBeVisible();
  await expect(page.getByText('• Reply to support tickets')).toBeVisible();
});

test('the profile is read-only', async ({ page }) => {
  await page.getByText('Alex Morgan', { exact: true }).tap();
  await expect(page.getByTestId('profile-total-items')).toBeVisible();

  // Nothing on the profile can be typed into or ticked; changes go through the permissions panel.
  await expect(page.locator('input, textarea, [role="checkbox"], [role="radio"]')).toHaveCount(0);
});

test('going back returns to the directory', async ({ page }) => {
  await page.getByText('Alex Morgan', { exact: true }).tap();
  await expect(page.getByText('User profile')).toBeVisible();

  await page.getByText('‹ Users').tap();

  await expect(page.getByTestId('user-row-1')).toBeVisible();
  await expect(page.getByText('User profile')).toHaveCount(0);
});
