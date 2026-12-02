const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Support' }).tap();
  await expect(page.getByText('Find answers to common questions or contact our support team.')).toBeVisible();
});

test('FAQ opens the HelpDesk window', async ({ page }) => {
  await page.getByRole('button', { name: 'FAQ' }).tap();

  await expect(page.getByText('Frequently Asked Questions')).toBeVisible();
  await expect(page.getByText('What is MyCombo?')).toBeVisible();

  await page.getByRole('button', { name: 'Go back' }).tap();
  await expect(page.getByText('Find answers to common questions or contact our support team.')).toBeVisible();
});

test('Need help opens the ticket submission window', async ({ page }) => {
  await page.getByRole('button', { name: 'Need help?' }).tap();

  await expect(page.getByText('Submit a support ticket')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Submit ticket' })).toBeVisible();

  await page.getByRole('button', { name: 'Go back' }).tap();
  await expect(page.getByText('Find answers to common questions or contact our support team.')).toBeVisible();
});
