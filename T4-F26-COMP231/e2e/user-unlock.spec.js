// US72 – As a User Admin, I want to unlock a locked account so that the user can sign in again.
//
// Acceptance test (Test 1): Unlock the account, then sign in as that user.
// Expected outcome: Sign-in succeeds.
// Note: Available only for locked accounts.
//
// Uses the app's sample data (no API URL), which has no sign-in, so this covers the User
// Admin's side: the profile shows sign-in as allowed again. The API acceptance test
// (US72AcceptanceTests) signs in as the user.

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Users' }).tap();
  await page.getByText('Chris Wong', { exact: true }).tap();
  await expect(page.getByTestId('profile-sign-in')).toContainText('Allowed');
});

/** Locks Chris's account the way a User Admin does (US71). */
async function lockAccount(page) {
  await page.getByTestId('lock-account').tap();
  await page.getByTestId('lock-account-confirm').tap();
  await expect(page.getByTestId('profile-sign-in')).toContainText('Locked on');
}

test('unlocking a locked account allows sign-in again', async ({ page }) => {
  await lockAccount(page);

  await page.getByTestId('unlock-account').tap();

  await expect(page.getByTestId('lock-message')).toHaveText(
    "Chris Wong's account is unlocked. They can sign in again.",
  );
  await expect(page.getByTestId('profile-sign-in')).toContainText('Allowed');
  await expect(page.getByTestId('profile-summary').getByTestId('locked-badge')).toHaveCount(0);

  // The directory no longer marks the account as locked.
  await page.getByText('‹ Users').tap();
  await expect(page.getByTestId('user-row-4')).toBeVisible();
  await expect(page.getByTestId('user-row-4').getByTestId('locked-badge')).toHaveCount(0);
});

test('Unlock is available only for locked accounts', async ({ page }) => {
  // Not locked: only the Lock button is offered.
  await expect(page.getByTestId('lock-account')).toBeVisible();
  await expect(page.getByTestId('unlock-account')).toHaveCount(0);

  await lockAccount(page);
  await expect(page.getByTestId('unlock-account')).toBeVisible();
  await expect(page.getByTestId('lock-account')).toHaveCount(0);

  // After unlocking, it goes back to offering Lock.
  await page.getByTestId('unlock-account').tap();
  await expect(page.getByTestId('lock-account')).toBeVisible();
  await expect(page.getByTestId('unlock-account')).toHaveCount(0);
});
