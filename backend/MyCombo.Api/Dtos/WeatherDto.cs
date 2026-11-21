namespace MyCombo.Api.Dtos;

// Weather forecast information returned to the app.
public sealed record HourlyWeatherDto(
    string Time,
    decimal TemperatureC,
    string IconUrl);

public sealed record WeatherDto(
    string Location,
    decimal TemperatureC,
    decimal FeelsLikeC,
    string Condition,
    string IconUrl,
    decimal HighC,
    decimal LowC,
    int Humidity,
    decimal WindSpeedKph,
    IReadOnlyList<HourlyWeatherDto> HourlyForecast
);