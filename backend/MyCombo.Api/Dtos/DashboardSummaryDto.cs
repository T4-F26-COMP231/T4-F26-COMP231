using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

/// <summary>
/// US02 – what the Home Dashboard shows below today's outfit: the account shortcut
/// (name and email) and the wardrobe summary (item counts and saved outfits).
/// </summary>
public record DashboardSummaryDto(
    int UserId,
    string DisplayName,
    string Email,
    int TotalItems,
    IReadOnlyList<CategoryCountDto> ItemsByCategory,
    int SavedOutfits);

/// <summary>How many wardrobe items are in one category. Every category is listed, even with 0 items.</summary>
public record CategoryCountDto(ItemCategory Category, int Count);
