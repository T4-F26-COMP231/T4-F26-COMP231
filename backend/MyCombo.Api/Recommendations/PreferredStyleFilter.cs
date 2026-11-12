using MyCombo.Api.Models;

namespace MyCombo.Api.Recommendations;

/// <summary>
/// Narrows the wardrobe to the user's preferred styles before outfits are built (US07),
/// so every suggested outfit matches how the user likes to dress.
/// </summary>
public static class PreferredStyleFilter
{
    /// <summary>
    /// Keeps only items tagged with one of <paramref name="preferredStyles"/>.
    /// With no preferred styles every item is kept. Items with no style tag are left out
    /// while a preference is set, because they cannot be shown to match it.
    /// Works on EF Core queries (runs in SQL) and on in-memory lists via AsQueryable().
    /// </summary>
    public static IQueryable<ClothingItem> WhereMatchesPreferredStyles(
        this IQueryable<ClothingItem> items,
        IReadOnlyCollection<ItemStyle>? preferredStyles)
    {
        if (preferredStyles is null || preferredStyles.Count == 0)
        {
            return items;
        }

        // Copy to a list so EF Core can translate Contains into SQL IN (...).
        var styles = preferredStyles.Distinct().ToList();

        return items.Where(i => i.Style != null && styles.Contains(i.Style.Value));
    }
}
