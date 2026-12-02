using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

/// <summary>
/// One item the user has not worn in the last 30 days (US52).
/// WearCount is the lifetime total, and LastWornOn is null for an item that was never worn.
/// DaysNotWorn counts from the last wear, or from AddedOn when the item was never worn.
/// </summary>
public record NotWornItemDto(
    int ItemId,
    string? Name,
    ItemCategory Category,
    string? Colour,
    string? PhotoUrl,
    int WearCount,
    DateOnly? LastWornOn,
    DateOnly AddedOn,
    int DaysNotWorn);
