using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

/// <summary>
/// One wardrobe item with how many times it has been worn (US53).
/// LastWornOn is null for an item that was never worn.
/// </summary>
public record WearCountDto(
    int ItemId,
    string? Name,
    ItemCategory Category,
    string? Colour,
    string? PhotoUrl,
    int WearCount,
    DateOnly? LastWornOn);
