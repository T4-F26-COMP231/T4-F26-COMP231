using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

/// <summary>One card in the Saved Outfits grid (US31): the outfit and the items in it.</summary>
public record SavedOutfitDto(
    int Id,
    string Name,
    string? Tag,
    DateTime CreatedAt,
    IReadOnlyList<SavedOutfitItemDto> Items);

/// <summary>An item shown on a saved outfit card. Category is sent as text, e.g. "Top".</summary>
public record SavedOutfitItemDto(int Id, string? Name, ItemCategory Category, string? PhotoUrl);
