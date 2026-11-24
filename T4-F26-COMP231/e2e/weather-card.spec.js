
const { test, expect } = require('@playwright/test');

//Sample weather response
const mockWeather = {
    location: 'Toronto',
    temperatureC: 4,
    condition: 'Cloudy',
    iconUrl: 'https://example.com/cloudy.png',
    highC: 6,
    lowC: 1,
    feelsLikeC: 2,
    humidity: 75,
    windSpeedKph: 12,
    hourlyForecast: [
        {
            time: '10:00',
            temperatureC: 4,
            iconUrl: 'https://example.com/cloudy.png',
        },
    ],
};

//Mock backend weather API
async function mockWeatherApi(page) {
    await page.route('**/api/weather?**', async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(mockWeather),
        });
    });
}

//US34 - TSK4: Weather card acceptance tests
test.describe('Weather Card Acceptance Tests', () => {

    test('displays weather using GPS', async ({ page, context }) => {
        await context.grantPermissions(['geolocation']);
        await context.setGeolocation({
            latitude: 43.65,
            longitude: -79.38,
        });

        await mockWeatherApi(page);
        await page.goto('/');

        await expect(
            page.getByTestId('weather-location')).toHaveText('Toronto');

        await expect(
            page.getByTestId('weather-temperature')).toHaveText('4°');

        await expect(
            page.getByTestId('weather-condition')).toHaveText('Cloudy');
    });

    test('displays weather details', async ({ page, context }) => {
        await context.grantPermissions(['geolocation']);
        await context.setGeolocation({
            latitude: 43.65,
            longitude: -79.38,
        });

        await mockWeatherApi(page);
        await page.goto('/');

        await expect(
            page.getByTestId('weather-card').getByText('75%')).toBeVisible();

        await expect(
            page.getByTestId('weather-card').getByText('12 km/h')).toBeVisible();

        await expect(
            page.getByTestId('hourly-forecast')).toBeVisible();

        await expect(
            page.getByText('Feels like 2°')).toBeVisible();
    });

    test('shows postal code fallback when GPS is denied', async ({ page, context }) => {

        await context.grantPermissions([]);
        await mockWeatherApi(page);
        await page.goto('/');

        await expect(
            page.getByRole('textbox', { name: 'Postal code' })).toBeVisible();

        await expect(
            page.getByText('Location unavailable. Enter a postal code.')).toBeVisible();
    });

    test('loads weather using a valid postal code', async ({ page, context }) => {

        await context.grantPermissions([]);

        let requestedPostalCode = '';

        await page.route('**/api/weather?**', async (route) => {
            const url = new URL(route.request().url());

            requestedPostalCode = url.searchParams.get('postalCode');

            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(mockWeather),
            });
        });

        await page.goto('/');

        await page.getByRole('textbox', { name: 'Postal code' }).fill('M5V 1E6');

        await page.getByRole('button', {
            name: 'Load weather by postal code',
        }).click();

        await expect(
            page.getByTestId('weather-location')).toHaveText('Toronto');

        expect(requestedPostalCode).toBe('M5V1E6');
    });

    test('rejects invalid postal code', async ({ page, context }) => {

        await context.grantPermissions([]);
        await mockWeatherApi(page);
        await page.goto('/');

        await page.getByRole('textbox', { name: 'Postal code' }).fill('12345');

        await page.getByRole('button', {
            name: 'Load weather by postal code',
        }).click();

        await expect(
            page.getByText('Please enter a valid Canadian postal code.')).toBeVisible();
    });

    test('shows fallback when weather API fails', async ({ page, context }) => {

        await context.grantPermissions(['geolocation']);
        await context.setGeolocation({
            latitude: 43.65,
            longitude: -79.38,
        });

        await page.route('**/api/weather?**', async (route) => {
            await route.fulfill({
                status: 502,
                contentType: 'application/json',
                body: JSON.stringify({ error: 'Weather unavailable' }),
            });
        });

        await page.goto('/');

        await expect(
            page.getByText('Location unavailable. Enter a postal code.')).toBeVisible();

        await expect(
            page.getByRole('textbox', { name: 'Postal code' })).toBeVisible();
    });

});
