// US36 – As a Regular User, I want waterproof outerwear suggested when rain or snow is forecast
// so that I stay dry.
//
// US36 TSK03: automated acceptance test for the rain/snow rule (#71).
//
// Acceptance test (Test 1): Generate an outfit when rain is forecast.
// Expected outcome: The outfit includes a jacket tagged waterproof.
//
// The rule: when the forecast mentions rain, drizzle, sleet, snow, a blizzard or ice pellets,
// the Home dashboard suggests only items tagged waterproof. On a dry day, any item can be suggested.
//
// The weather and the wardrobe are mocked, so the backend does not need to be running.
// Run with: npm run test:e2e:rainsnow

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const CATEGORIES = ['top', 'bottom', 'footwear', 'accessory'];

// Every category has one item that is not waterproof, listed first, and one that is.
// All items are black, so the colour rule never leaves one out.
const testWardrobe = [
  { id: 301, name: 'Cotton shirt', category: 'Top', isWaterproof: false },
  { id: 302, name: 'Waterproof rain jacket', category: 'Top', isWaterproof: true },
  { id: 303, name: 'Cotton chinos', category: 'Bottom', isWaterproof: false },
  { id: 304, name: 'Waterproof trousers', category: 'Bottom', isWaterproof: true },
  { id: 305, name: 'Suede loafers', category: 'Footwear', isWaterproof: false },
  { id: 306, name: 'Rain boots', category: 'Footwear', isWaterproof: true },
  { id: 307, name: 'Leather belt', category: 'Accessory', isWaterproof: false },
  { id: 308, name: 'Waterproof watch', category: 'Accessory', isWaterproof: true },
].map((item) => ({
  userId: 1,
  colour: 'Black',
  pattern: 'Solid',
  fit: 'Regular',
  formality: 'Casual',
  photoUrl: null,
  ...item,
}));

// The only items that can be suggested when rain or snow is forecast.
const WET_WEATHER_OUTFIT = {
  top: 'Waterproof rain jacket',
  bottom: 'Waterproof trousers',
  footwear: 'Rain boots',
  accessory: 'Waterproof watch',
};

const NOT_WATERPROOF = testWardrobe.filter((item) => !item.isWaterproof).map((item) => item.name);

function weatherWith(condition) {
  return {
    location: 'Toronto',
    temperatureC: 8,
    condition,
    iconUrl: 'https://example.com/weather.png',
    highC: 10,
    lowC: 6,
    feelsLikeC: 6,
    humidity: 80,
    windSpeedKph: 15,
    hourlyForecast: [{ time: '10:00', temperatureC: 8, iconUrl: 'https://example.com/weather.png' }],
  };
}

// Opens the Home dashboard with the test wardrobe and the given forecast.
async function openDashboard(page, context, condition) {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 43.65, longitude: -79.38 });

  await page.addInitScript((wardrobe) => {
    localStorage.setItem('mycombo_wardrobe_items', JSON.stringify(wardrobe));
    localStorage.setItem('mycombo_rested_items', JSON.stringify({}));
  }, testWardrobe);

  await page.route('**/api/wardrobe?**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(testWardrobe) }));
  await page.route('**/api/weather?**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(weatherWith(condition)) }));
  await page.route('**/api/users/1/outfits', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));

  await page.goto('/');
  await expect(page.getByTestId('weather-condition')).toHaveText(condition);
}

const itemName = (page, category) => page.getByTestId(`outfit-item-name-${category}`);
const itemDetails = (page, category) => page.getByTestId(`outfit-item-details-${category}`);

// The suggested outfit is the waterproof one, and every item in it shows the waterproof tag.
async function expectWaterproofOutfit(page) {
  for (const category of CATEGORIES) {
    await expect(itemName(page, category), category).toHaveText(WET_WEATHER_OUTFIT[category]);
    await expect(itemDetails(page, category), category).toHaveText(/ - waterproof$/);
  }
}

// The generator moves on to an item it has not shown yet each time, so with two items in a
// category, one suggestion could be the waterproof one by chance. Checking the suggestion and
// the next two replacements covers every item, so an item that is not waterproof would show up.
async function expectOnlyWaterproofSuggestions(page) {
  await expectWaterproofOutfit(page);
  for (let n = 0; n < 2; n += 1) {
    await page.getByTestId('replace-outfit-button').tap();
    await expectWaterproofOutfit(page);
  }
}

// The names of the items in the suggested outfit.
async function suggestedNames(page) {
  await expect(itemName(page, 'top')).toBeVisible();
  return Promise.all(CATEGORIES.map((category) => itemName(page, category).textContent()));
}

test.describe('US36 - Rain and Snow Acceptance Tests', () => {
  test('when rain is forecast, the outfit includes a jacket tagged waterproof', async ({ page, context }) => {
    await openDashboard(page, context, 'Moderate rain');

    for (let n = 0; n < 3; n += 1) {
      await expect(itemName(page, 'top')).toHaveText('Waterproof rain jacket');
      await expect(itemDetails(page, 'top')).toHaveText('top - black - solid - regular - casual - waterproof');
      await page.getByTestId('replace-outfit-button').tap();
    }
  });

  test('when rain is forecast, every suggested item is waterproof', async ({ page, context }) => {
    await openDashboard(page, context, 'Moderate rain');

    await expectOnlyWaterproofSuggestions(page);
  });

  test('when snow is forecast, every suggested item is waterproof', async ({ page, context }) => {
    await openDashboard(page, context, 'Heavy snow');

    await expectOnlyWaterproofSuggestions(page);
  });

  for (const condition of ['Light rain shower', 'Patchy light drizzle', 'Moderate or heavy sleet', 'Ice pellets', 'Blizzard']) {
    test(`a "${condition}" forecast also gets only waterproof items`, async ({ page, context }) => {
      await openDashboard(page, context, condition);

      await expectOnlyWaterproofSuggestions(page);
    });
  }

  test('when no rain or snow is forecast, items that are not waterproof are suggested too', async ({ page, context }) => {
    await openDashboard(page, context, 'Sunny');

    // Each category has two items, so two suggestions in a row show both of them.
    const shown = new Set(await suggestedNames(page));
    await page.getByTestId('replace-outfit-button').tap();
    await expect.poll(async () => {
      for (const name of await suggestedNames(page)) shown.add(name);
      return NOT_WATERPROOF.filter((name) => shown.has(name));
    }).toEqual(NOT_WATERPROOF);
  });
});
