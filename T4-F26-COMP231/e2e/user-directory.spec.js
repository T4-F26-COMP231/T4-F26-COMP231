// US77 – As a User Admin, I want to view a list of all app users.
//
// Acceptance test (Test 1): Open the user directory.
// Expected outcome: A paged list of all app users is displayed with their name, email,
// and role, along with working pagination controls.
//
// Uses the app's sample data (no API URL), which matches the API's sample users.

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Users' }).tap();
});

test('user directory displays table header and all app users with roles', async ({ page }) => {
  // Table headers are visible
  await expect(page.getByText('Name', { exact: true })).toBeVisible();
  await expect(page.getByText('Email', { exact: true })).toBeVisible();
  await expect(page.getByText('Role', { exact: true })).toBeVisible();

  // All sample users are listed with their details
  await expect(page.getByTestId('user-row-1')).toBeVisible();
  await expect(page.getByText('Alex Morgan')).toBeVisible();
  await expect(page.getByText('alex@example.com')).toBeVisible();

  await expect(page.getByTestId('user-row-2')).toBeVisible();
  await expect(page.getByText('Sam Lee')).toBeVisible();
  await expect(page.getByText('sam@example.com')).toBeVisible();

  await expect(page.getByTestId('user-row-3')).toBeVisible();
  await expect(page.getByText('Jordan Patel')).toBeVisible();
  await expect(page.getByText('jordan@example.com')).toBeVisible();

  await expect(page.getByTestId('user-row-4')).toBeVisible();
  await expect(page.getByText('Chris Wong')).toBeVisible();
  await expect(page.getByText('chris@example.com')).toBeVisible();
});

test('user directory displays pagination controls and user counts', async ({ page }) => {
  const pagination = page.getByTestId('pagination-controls');
  await expect(pagination).toBeVisible();

  const indicator = page.getByTestId('page-indicator');
  await expect(indicator).toContainText('Page 1 of 1');

  const totalCount = page.getByTestId('total-users-count');
  await expect(totalCount).toContainText('4 users');

  const prevButton = page.getByTestId('prev-page-button');
  await expect(prevButton).toBeVisible();
  const nextButton = page.getByTestId('next-page-button');
  await expect(nextButton).toBeVisible();

  // Boundary checks: on page 1 of 1, both buttons are disabled
  await expect(prevButton).toHaveAttribute('aria-disabled', 'true');
  await expect(nextButton).toHaveAttribute('aria-disabled', 'true');
});

test('pagination buttons meet mobile touch target accessibility standards', async ({ page }) => {
  const prevButton = page.getByTestId('prev-page-button');
  const prevBox = await prevButton.boundingBox();
  expect(prevBox.height).toBeGreaterThanOrEqual(44);
  expect(prevBox.width).toBeGreaterThanOrEqual(44);

  const nextButton = page.getByTestId('next-page-button');
  const nextBox = await nextButton.boundingBox();
  expect(nextBox.height).toBeGreaterThanOrEqual(44);
  expect(nextBox.width).toBeGreaterThanOrEqual(44);
});
