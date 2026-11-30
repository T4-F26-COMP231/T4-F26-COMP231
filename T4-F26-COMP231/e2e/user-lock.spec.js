// US71 – As a User Admin, I want to lock a user account so that the account cannot sign in
// while a problem is investigated.
//
// Acceptance test (Test 1): Lock a user account, then try to sign in as that user.
// Expected outcome: Sign-in is refused with an "account locked" message.
// Note: Locking ends the user's active sessions.
//
// Uses the app's sample data (no API URL), which has no sign-in, so this covers the User
// Admin's side: the profile shows sign-in as blocked. The API acceptance test
// (US71AcceptanceTests) tries to sign in as the user.

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Users' }).tap();
  await page.getByText('Alex Morgan', { exact: true }).tap();
  await expect(page.getByTestId('profile-sign-in')).toContainText('Allowed');
});

test('locking an account blocks sign-in and signs the user out', async ({ page }) => {
  await page.getByTestId('lock-account').tap();

  // The admin is told what locking does before confirming.
  await expect(page.getByTestId('lock-confirm')).toContainText(
    "Lock Alex Morgan's account? They will be signed out and cannot sign in until the account is unlocked.",
  );
  await page.getByTestId('lock-account-confirm').tap();

  await expect(page.getByTestId('lock-message')).toHaveText(
    "Alex Morgan's account is locked. They have been signed out.",
  );
  await expect(page.getByTestId('profile-sign-in')).toContainText('Locked on');
  await expect(page.getByTestId('profile-summary').getByTestId('locked-badge')).toBeVisible();

  // The directory marks the account as locked.
  await page.getByText('‹ Users').tap();
  await expect(page.getByTestId('user-row-1').getByTestId('locked-badge')).toBeVisible();
  await expect(page.getByTestId('user-row-2').getByTestId('locked-badge')).toHaveCount(0);
});

test('cancelling the confirmation leaves the account able to sign in', async ({ page }) => {
  await page.getByTestId('lock-account').tap();
  await page.getByText('Cancel', { exact: true }).tap();

  await expect(page.getByTestId('lock-confirm')).toHaveCount(0);
  await expect(page.getByTestId('profile-sign-in')).toContainText('Allowed');
  await expect(page.getByTestId('profile-summary').getByTestId('locked-badge')).toHaveCount(0);
  await expect(page.getByTestId('lock-account')).toBeVisible();
});
