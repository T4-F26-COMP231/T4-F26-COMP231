// @ts-check
// US10 – As a Regular User, I want to take a photo of a clothing item with my phone camera so that I can add it to my digital wardrobe.
//
// Acceptance test (Test 1): Open the camera to capture a photo of a clothing item.
// Expected outcome:
//   1. Tapping "Take photo" opens a camera popup modal rather than an in-place viewer.
//   2. The camera view is a centered popup window that does not take up the entire screen.
//   3. The popup window contains a live viewfinder frame, a snap button ("Take picture"), a flip button ("Flip camera"), and a cancel button ("Cancel").
//   4. The camera controls meet mobile touch target accessibility standards (min 44px).
//   5. Tapping "Flip camera" triggers the flip action cleanly.
//   6. Tapping "Cancel" closes the camera popup modal without setting a photo.
//   7. Tapping the form "Cancel" button clears any active photo and resets fields to defaults.

const { test, expect } = require('@playwright/test');

// Standard mobile phone viewport (iPhone 14/15 portrait)
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const MIN_TOUCH_TARGET = 44;

test.describe('US10 / TSK03 - Item Capturing Acceptance Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Switch to Wardrobe tab (ItemDetails)
    await page.getByRole('tab', { name: 'Wardrobe' }).tap();
    await page.getByTestId('add-item-button').tap();
  });

  test('displays initial state with no photo selected and Take photo button', async ({ page }) => {
    await expect(page.getByText('Classify your item')).toBeVisible();
    await expect(page.getByText('No photo selected')).toBeVisible();

    const takePhotoButton = page.getByTestId('take-photo-button');
    await expect(takePhotoButton).toBeVisible();
    await expect(takePhotoButton).toHaveText('Take photo');

    // Verify touch target is comfortable to tap
    const box = await takePhotoButton.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    }
  });

  test('tapping Take photo opens the camera popup modal with viewfinder and controls', async ({ page }) => {
    await page.getByTestId('take-photo-button').tap();

    const modal = page.getByTestId('camera-modal');
    await expect(modal).toBeVisible();

    // Verify popup modal does not cover the entire screen (centered card window)
    const modalBox = await modal.boundingBox();
    expect(modalBox).not.toBeNull();
    if (modalBox) {
      expect(modalBox.width).toBeLessThanOrEqual(360);
      expect(modalBox.height).toBeLessThan(844);
    }

    // Verify viewfinder frame and controls
    const previewFrame = page.getByTestId('camera-preview-frame');
    const captureButton = page.getByTestId('camera-capture-button');
    const cancelButton = page.getByTestId('camera-cancel-button');
    const flipButton = page.getByTestId('camera-flip-button');

    await expect(previewFrame).toBeVisible();
    await expect(captureButton).toBeVisible();
    await expect(captureButton).toHaveText('Take picture');
    await expect(cancelButton).toBeVisible();
    await expect(cancelButton).toHaveText('Cancel');
    await expect(flipButton).toBeVisible();
    await expect(flipButton).toContainText('Flip camera');

    // Verify action buttons meet mobile touch target minimum height
    const captureBox = await captureButton.boundingBox();
    const cancelBox = await cancelButton.boundingBox();
    expect(captureBox).not.toBeNull();
    expect(cancelBox).not.toBeNull();
    if (captureBox && cancelBox) {
      expect(captureBox.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
      expect(cancelBox.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    }
  });

  test('tapping Flip camera triggers the flip action', async ({ page }) => {
    await page.getByTestId('take-photo-button').tap();

    const flipButton = page.getByTestId('camera-flip-button');
    await expect(flipButton).toBeVisible();

    // Tapping flip camera should toggle facing cleanly without crashing or closing modal
    await flipButton.tap();
    await expect(page.getByTestId('camera-modal')).toBeVisible();
    await expect(flipButton).toBeVisible();
  });

  test('tapping Cancel in camera modal dismisses the popup and leaves state unchanged', async ({ page }) => {
    await page.getByTestId('take-photo-button').tap();

    const modal = page.getByTestId('camera-modal');
    await expect(modal).toBeVisible();

    // Dismiss camera popup
    await page.getByTestId('camera-cancel-button').tap();
    await expect(modal).not.toBeVisible();

    // Remains on ItemDetails with placeholder intact
    await expect(page.getByText('No photo selected')).toBeVisible();
    await expect(page.getByTestId('take-photo-button')).toBeVisible();
  });

  test('tapping form Cancel button returns to wardrobe page and resets fields to default', async ({ page }) => {
    const cancelFormBtn = page.getByTestId('cancel-item-button');
    await expect(cancelFormBtn).toBeVisible();

    await cancelFormBtn.tap();
    await expect(page.getByText('My Wardrobe')).toBeVisible();

    // Re-open form to verify fields were reset to default
    await page.getByTestId('add-item-button').tap();
    await expect(page.getByText('No photo selected')).toBeVisible();
    await expect(page.getByText('Top', { exact: true })).toBeVisible();
  });
});
