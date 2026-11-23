// @ts-check
// US10 – As a Regular User, I want to take a photo of a clothing item with my phone camera so that I can add it to my digital wardrobe.
//
// Acceptance test (TSK04 - Item Uploading):
//   1. Verify the "Upload photo" action button is visible, properly labeled, and meets touch target standards.
//   2. Attempting to save without a photo triggers the top red error message.
//   3. Selecting a photo from the device loads the photo preview and hides the placeholder.
//   4. Tapping "Save item" uploads the photo to Blob Storage.
//   5. Upon successful upload, a green bottom popup toast confirms the upload ("Photo uploaded successfully!").
//   6. Upon successful upload and save, the photo preview is cleared and form fields reset back to defaults.

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const MIN_TOUCH_TARGET = 44;

test.describe('US10 / TSK04 - Item Uploading Acceptance Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Switch to Wardrobe tab (ItemDetails)
    await page.getByRole('tab', { name: 'Wardrobe' }).tap();
    await page.getByTestId('add-item-button').tap();
  });

  test('displays Upload photo action button with accessible touch target', async ({ page }) => {
    const uploadButton = page.getByTestId('upload-photo-button');
    await expect(uploadButton).toBeVisible();
    await expect(uploadButton).toHaveText('Upload photo');

    const box = await uploadButton.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    }
  });

  test('attempting to save without a photo displays the top red error message', async ({ page }) => {
    // Attempt save without selecting or capturing a photo
    await page.getByText('Save item').tap();

    const topError = page.getByTestId('photo-upload-error');
    await expect(topError).toBeVisible();
    await expect(topError).toContainText('Please upload or take a photo first.');

    // Verify error toast does not cover entire width
    const errorBox = await topError.boundingBox();
    expect(errorBox).not.toBeNull();
    if (errorBox) {
      expect(errorBox.width).toBeLessThanOrEqual(360);
    }

    // Photo placeholder should still be displayed
    await expect(page.getByText('No photo selected')).toBeVisible();
  });

  test('selecting a photo loads preview, then saving uploads to Blob Storage and resets form', async ({ page }) => {
    // Intercept native file chooser triggered by ImagePicker
    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByTestId('upload-photo-button').tap(),
    ]);

    // Provide a valid 1x1 PNG image buffer
    const sampleImageBuffer = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
      0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
      0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
      0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49,
      0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
    ]);

    await fileChooser.setFiles({
      name: 'clothing-item.png',
      mimeType: 'image/png',
      buffer: sampleImageBuffer,
    });

    // Verify preview is displayed and placeholder is hidden
    const capturedPhoto = page.getByTestId('captured-photo');
    await expect(capturedPhoto).toBeVisible();
    await expect(page.getByText('No photo selected')).not.toBeVisible();

    // Tap Save item to initiate upload to Blob Storage
    await page.getByText('Save item').tap();

    // Verify the green bottom popup toast appears confirming successful upload
    const statusToast = page.getByTestId('photo-upload-status');
    await expect(statusToast).toBeVisible();
    await expect(statusToast).toContainText('Photo uploaded successfully!');

    // Verify image preview is cleared back to placeholder
    await expect(page.getByText('No photo selected')).toBeVisible();
    await expect(page.getByTestId('captured-photo')).not.toBeVisible();

    // Verify fields reset back to defaults
    await expect(page.getByText('Top', { exact: true })).toBeVisible();
  });
});
