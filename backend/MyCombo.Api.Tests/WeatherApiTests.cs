using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using MyCombo.Api.Dtos;
using MyCombo.Api.Services;

namespace MyCombo.Api.Tests;

//US34- TSK4: Weather Api acceptance tests
public class WeatherApiTests
{
    //Sample weather data for testing
    private static readonly WeatherDto SampleWeather = new(
        "Toronto",
        4m,
        2m,
        "Cloudy",
        "https://example.com/cloudy.png",
        6m,
        1m,
        75,
        12m,
        new List<HourlyWeatherDto>()
    );

    //Create a test Api with a fake weather service
    private static HttpClient CreateClient(bool simulateFailure = false)
    {
        var factory = new IsolatedApiFactory().WithWebHostBuilder(builder =>
        {
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IWeatherService>();

                services.AddSingleton<IWeatherService>(
                    new FakeWeatherService(simulateFailure)
                );
            });
        });
        return factory.CreateClient();
    }

    [Fact]
    public async Task GetWeather_WithGps_Returns200()
    {
        using var client = CreateClient();

        var response = await client.GetAsync("/api/weather?latitude=43.65&longitude=-79.38");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var weather = await response.Content.ReadFromJsonAsync<WeatherDto>();

        Assert.NotNull(weather);
        Assert.Equal("Toronto", weather.Location);
        Assert.Equal(4m, weather.TemperatureC);
        Assert.Equal("Cloudy", weather.Condition);
    }

    [Fact]
    public async Task GetWeather_WithPostalCode_Returns200()
    {
        using var client = CreateClient();

        var response = await client.GetAsync("/api/weather?postalCode=M5V1E6");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var weather = await response.Content.ReadFromJsonAsync<WeatherDto>();

        Assert.NotNull(weather);
        Assert.Equal("Toronto", weather.Location);
    }

    [Fact]
    public async Task GetWeather_WithoutLocation_Returns400()
    {
        using var client = CreateClient();

        var response = await client.GetAsync("/api/weather");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task GetWeather_WithOnlyLatitude_Returns400()
    {
        using var client = CreateClient();

        var response = await client.GetAsync("/api/weather?latitude=43.65");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task GetWeather_WithOnlyLongitude_Returns400()
    {
        using var client = CreateClient();

        var response = await client.GetAsync("/api/weather?longitude=79.38");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task GetWeather_WhenProviderFails_Returns502()
    {
        using var client = CreateClient(simulateFailure: true);

        var response =await client.GetAsync("/api/weather?postalCode=M5V1E6");

        Assert.Equal(HttpStatusCode.BadGateway, response.StatusCode);
    }

    //Fake service avoids real WeatherAPI requests
    private sealed class FakeWeatherService(bool simulateFailure) : IWeatherService
    {
        public Task<WeatherDto> GetAsync(
            double? latitude,
            double? longitude,
            string? postalCode,
            CancellationToken cancellationToken)
        {
            if (simulateFailure)
            {
                throw new HttpRequestException("Weather provider unavailable.");
            }

            return Task.FromResult(SampleWeather);
        }
    }
}