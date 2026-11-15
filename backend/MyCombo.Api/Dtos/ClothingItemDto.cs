using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

// US14 TSK2: Client data required to create a clothing item.
public sealed record ClothingItemDto(
    string? Name,
    string? PhotoUrl,
    ItemCategory Category,
    string? Colour,
    string? Pattern,
    ItemFit? Fit,
    ItemFormality? Formality,
    ItemStyle? Style,
    bool IsWaterproof);