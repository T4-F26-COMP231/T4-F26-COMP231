using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

/// <summary>
/// Today's outfit on the Home Dashboard (US02). When the wardrobe has no item in a required
/// category, Items is empty and MissingCategories lists what to add, e.g. ["Footwear"].
/// </summary>
public record DailyOutfitDto(
    DateOnly Date,
    IReadOnlyList<DailyOutfitItemDto> Items,
    IReadOnlyList<ItemCategory> MissingCategories);

/// <summary>An item in the daily outfit. Category is sent as text, e.g. "Top".</summary>
public record DailyOutfitItemDto(int Id, string? Name, ItemCategory Category, string? Colour, string? PhotoUrl);
