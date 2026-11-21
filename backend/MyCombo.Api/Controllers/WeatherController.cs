using Microsoft.AspNetCore.Mvc;
using MyCombo.Api.Dtos;
using MyCombo.Api.Services;

namespace MyCombo.Api.Controllers;

[ApiController]
[Route("/api/weather")]
public sealed class WeatherController(IWeatherService weatherService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<WeatherDto>> Get(
        [FromQuery] double? latitude,
        [FromQuery] double? longitude,
        [FromQuery] string? postalCode,
        CancellationToken cancellationToken)
    {
        //Coordinates must be suppiled together.
        if ((latitude.HasValue || longitude.HasValue) && (!latitude.HasValue || !longitude.HasValue))
        {
            return BadRequest("Latitude and longitude must be provided together.");
        }

        //At least one location method is required
        if (!latitude.HasValue &&
            string.IsNullOrWhiteSpace(postalCode))
        {
            return BadRequest("Location or postal code is required.");
        }

        try
        {
            return Ok(await weatherService.GetAsync(
                latitude,
                longitude,
                postalCode,
                cancellationToken));
        }
        catch (HttpRequestException exception)
        {
            // WeatherAPI failures are returned as gateway errors.
            return Problem(
                detail: exception.Message,
                statusCode: StatusCodes.Status502BadGateway);
        }
    }
}