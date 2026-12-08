// US35 – As a Regular User, I want suggested outfits to suit today's temperature
// so that I am dressed warmly enough or cool enough.
//
// US35 TSK03: Write the automated acceptance test for the temperature rule (#68).
//
// Acceptance test (Test 1): Generate an outfit when the forecast is -5°C.
// Expected outcome: The outfit includes a warm layer recommendation.
//
// The rule: when the temperature is below 5°C and an outfit suggestion is shown,
// the Home Dashboard displays the Cold Weather Advisory recommending an additional warm layer.
// Temperatures of 5°C or higher (or missing/invalid values) do not trigger it.
//
// Weather and wardrobe requests are mocked so the backend does not need to be running.
// Run with: npm run test:e2e:temperature

const { test, expect } = require('@playwright/test');
const { requiresWarmLayer } = require('../src/utils/temperatureRules');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const CATEGORIES = ['top', 'bottom', 'footwear', 'accessory'];

const testWardrobe = [
  { id: 401, name: 'Cotton shirt', category: 'Top' },
  { id: 402, name: 'Crewneck sweater', category: 'Top' },
  { id: 403, name: 'Navy chinos', category: 'Bottom' },
  { id: 404, name: 'Dark jeans', category: 'Bottom' },
  { id: 405, name: 'White sneakers', category: 'Footwear' },
  { id: 406, name: 'Leather boots', category: 'Footwear' },
  { id: 407, name: 'Leather belt', category: 'Accessory' },
  { id: 408, name: 'Wool scarf', category: 'Accessory' },
].map((item) => ({
  userId: 1,
  colour: 'Black',
  pattern: 'Solid',
  fit: 'Regular',
  formality: 'Casual',
  isWaterproof: false,
  photoUrl: null,
  ...item,
}));

function weatherAt(temperatureC, condition = 'Clear') {
  return {
    location: 'Toronto',
    temperatureC,
    condition,
    iconUrl: 'https://example.com/weather.png',
    highC: temperatureC + 2,
    lowC: temperatureC - 2,
    feelsLikeC: temperatureC - 2,
    humidity: 65,
    windSpeedKph: 12,
    hourlyForecast: [{ time: '10:00', temperatureC, iconUrl: 'https://example.com/weather.png' }],
  };
}

async function openDashboardWithWeather(page, context, weatherPayload, { grantGps = true } = {}) {
  if (grantGps) {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 43.65, longitude: -79.38 });
  } else {
    await context.grantPermissions([]);
  }

  await page.addInitScript((wardrobe) => {
    localStorage.setItem('mycombo_wardrobe_items', JSON.stringify(wardrobe));
    localStorage.setItem('mycombo_rested_items', JSON.stringify({}));
  }, testWardrobe);

  await page.route('**/api/wardrobe?**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(testWardrobe) }));
  await page.route('**/api/users/1/outfits', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));

  if (typeof weatherPayload === 'function') {
    await page.route('**/api/weather?**', weatherPayload);
  } else {
    await page.route('**/api/weather?**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(weatherPayload) }));
  }

  await page.goto('/');
}

async function expectOutfitVisible(page) {
  for (const category of CATEGORIES) {
    await expect(page.getByTestId(`outfit-item-name-${category}`), category).toBeVisible();
  }
}

test('requiresWarmLayer evaluates the below-5°C threshold accurately', () => {
  expect(requiresWarmLayer(-5)).toBe(true);
  expect(requiresWarmLayer(0)).toBe(true);
  expect(requiresWarmLayer(4)).toBe(true);
  expect(requiresWarmLayer(4.9)).toBe(true);

  expect(requiresWarmLayer(5)).toBe(false);
  expect(requiresWarmLayer(18)).toBe(false);
  expect(requiresWarmLayer(null)).toBe(false);
  expect(requiresWarmLayer(undefined)).toBe(false);
  expect(requiresWarmLayer(Number.NaN)).toBe(false);
  expect(requiresWarmLayer('4')).toBe(false);
});

test.describe('US35 - Temperature Rule Acceptance Tests', () => {
  test('when the forecast is -5°C, the warm-layer advisory is shown with the suggested outfit', async ({ page, context }) => {
    await openDashboardWithWeather(page, context, weatherAt(-5, 'Cold'));

    await expect(page.getByTestId('weather-temperature')).toHaveText('-5°');
    await expectOutfitVisible(page);

    const dialog = page.getByTestId('warm-layer-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Cold Weather Advisory');
    await expect(dialog).toContainText("Today's temperature is -5°C.");
    await expect(dialog).toContainText('Consider wearing an additional warm layer with your suggested outfit.');
  });

  for (const temp of [0, 4]) {
    test(`a cold forecast of ${temp}°C (< 5°C) also triggers the warm-layer advisory`, async ({ page, context }) => {
      await openDashboardWithWeather(page, context, weatherAt(temp, 'Chilly'));

      await expect(page.getByTestId('weather-temperature')).toHaveText(`${temp}°`);
      await expectOutfitVisible(page);
      await expect(page.getByTestId('warm-layer-dialog')).toContainText(`Today's temperature is ${temp}°C.`);
    });
  }

  test('dismissing the advisory hides it, and replacing the suggestion below 5°C shows it again', async ({ page, context }) => {
    await openDashboardWithWeather(page, context, weatherAt(-5, 'Cold'));

    const dialog = page.getByTestId('warm-layer-dialog');
    await expect(dialog).toBeVisible();

    await page.getByTestId('close-warm-layer-dialog').tap();
    await expect(dialog).toHaveCount(0);

    await page.getByTestId('replace-outfit-button').tap();
    await expect(dialog).toBeVisible();
  });

  for (const temp of [5, 18]) {
    test(`a forecast of ${temp}°C (>= 5°C) does not show the warm-layer advisory`, async ({ page, context }) => {
      await openDashboardWithWeather(page, context, weatherAt(temp, 'Mild'));

      await expect(page.getByTestId('weather-temperature')).toHaveText(`${temp}°`);
      await expectOutfitVisible(page);
      await expect(page.getByTestId('warm-layer-dialog')).toHaveCount(0);

      await page.getByTestId('replace-outfit-button').tap();
      await expectOutfitVisible(page);
      await expect(page.getByTestId('warm-layer-dialog')).toHaveCount(0);
    });
  }

  test('postal-code weather below 5°C shows the advisory and switching to 5°C+ keeps it hidden', async ({ page, context }) => {
    await openDashboardWithWeather(
      page,
      context,
      async (route) => {
        const postalCode = new URL(route.request().url()).searchParams.get('postalCode');
        const payload = postalCode === 'K1A0B1' ? weatherAt(12, 'Mild') : weatherAt(-5, 'Cold');
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(payload) });
      },
      { grantGps: false }
    );

    await page.getByRole('textbox', { name: 'Postal code' }).fill('M5V 1E6');
    await page.getByRole('button', { name: 'Load weather by postal code' }).click();

    await expect(page.getByTestId('weather-temperature')).toHaveText('-5°');
    await expectOutfitVisible(page);
    const dialog = page.getByTestId('warm-layer-dialog');
    await expect(dialog).toBeVisible();

    await page.getByTestId('close-warm-layer-dialog').tap();
    await expect(dialog).toHaveCount(0);

    await page.getByRole('button', { name: 'Change postal code' }).click();
    await page.getByRole('textbox', { name: 'Postal code' }).fill('K1A 0B1');
    await page.getByRole('button', { name: 'Load weather by postal code' }).click();

    await expect(page.getByTestId('weather-temperature')).toHaveText('12°');
    await expect(dialog).toHaveCount(0);
  });
});
