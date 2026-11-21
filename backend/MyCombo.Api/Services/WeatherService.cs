using System.Text.Json;
using MyCombo.Api.Dtos;

namespace MyCombo.Api.Services;

public interface IWeatherService
{
    Task<WeatherDto> GetAsync(
        double? latitude,
        double? longitude,
        string? postalCode,
        CancellationToken cancellationToken
    );
}

public sealed class WeatherService(HttpClient httpClient, IConfiguration configuration) : IWeatherService
{
    public async Task<WeatherDto> GetAsync(
        double? latitude,
        double? longitude,
        string? postalCode,
        CancellationToken cancellationToken)
    {
        var weatherApiKey = configuration["Weather-api-key"];

        if (string.IsNullOrWhiteSpace(weatherApiKey))
        {
            throw new InvalidOperationException("Weather-api-key is not configured.");
        }

        string locationQuery;

        //Device coordinates take priority
        if (latitude.HasValue && longitude.HasValue)
        {
            locationQuery = $"{latitude.Value}, {longitude.Value}";
        }
        else if (!string.IsNullOrWhiteSpace(postalCode))
        {
            //Postal code is used if device location is unavailable
            locationQuery = postalCode.Trim();
        }
        else
        {
            throw new ArgumentException("Either latitude/longitude or a postal code is required.");
        }

        var requestUri = $"forecast.json?key={Uri.EscapeDataString(weatherApiKey)}"
            + $"&q={Uri.EscapeDataString(locationQuery)}&days=1&aqi=no";

        using var response = await httpClient.GetAsync(requestUri, cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            throw new HttpRequestException($"WeatherAPI return HTTP {(int)response.StatusCode}.");
        }

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));

        var root = document.RootElement;
        var location = root.GetProperty("location");
        var current = root.GetProperty("current");
        var condition = current.GetProperty("condition");
        var forecastDay = root.GetProperty("forecast")
            .GetProperty("forecastday")[0];
        var day = forecastDay.GetProperty("day");

        //WeatherAPI returns a relative icon path beginning with //.
        var iconPath = condition.GetProperty("icon").GetString();

        if (string.IsNullOrWhiteSpace(iconPath))
        {
            throw new InvalidOperationException("WeatherAPI returned no weather icon.");
        }

        var iconUrl = iconPath.StartsWith("//", StringComparison.Ordinal) ? $"https:{iconPath}" : iconPath;

        var localTime = location.GetProperty("localtime").GetString() ?? "";
        var currentHour = localTime.Length >= 13
            && int.TryParse(localTime.Substring(11, 2), out var parsedHour)
                ? parsedHour
                : 0;

        var hourlyForecast = forecastDay.GetProperty("hour")
            .EnumerateArray()
            .Select(hour =>
            {
                var hourTime = hour.GetProperty("time").GetString() ?? "";
                var hourCondition = hour.GetProperty("condition");
                var hourIconPath = hourCondition.GetProperty("icon").GetString();
                var hourIconUrl = hourIconPath?.StartsWith("//", StringComparison.Ordinal) == true
                    ? $"https:{hourIconPath}"
                    : hourIconPath ?? iconUrl;

                return new HourlyWeatherDto(
                    hourTime.Length >= 16 ? hourTime.Substring(11, 5) : hourTime,
                    hour.GetProperty("temp_c").GetDecimal(),
                    hourIconUrl);
            })
            .Where(hour => hour.Time.Length >= 5)
            .OrderBy(hour =>
            {
                var separator = hour.Time.IndexOf(':');
                return separator > 0
                    && int.TryParse(hour.Time[..separator], out var hourValue)
                        ? hourValue
                        : 24;
            })
            .SkipWhile(hour =>
            {
                var separator = hour.Time.IndexOf(':');
                return separator > 0
                    && int.TryParse(hour.Time[..separator], out var hourValue)
                    && hourValue < currentHour;
            })
            .Take(5)
            .ToList();

        // Convert WeatherAPI's response to the application's DTO.
        return new WeatherDto(
            location.GetProperty("name").GetString() ?? "Current location",
            current.GetProperty("temp_c").GetDecimal(),
            current.GetProperty("feelslike_c").GetDecimal(),
            condition.GetProperty("text").GetString() ?? "Unknown",
            iconUrl,
            day.GetProperty("maxtemp_c").GetDecimal(),
            day.GetProperty("mintemp_c").GetDecimal(),
            current.GetProperty("humidity").GetInt32(),
            current.GetProperty("wind_kph").GetDecimal(),
            hourlyForecast);
    }

}