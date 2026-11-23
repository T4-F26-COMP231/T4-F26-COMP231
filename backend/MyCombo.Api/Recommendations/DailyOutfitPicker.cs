using MyCombo.Api.Models;

namespace MyCombo.Api.Recommendations;

/// <summary>
/// Picks the outfit shown on the Home Dashboard for one day (US02): a top, a bottom and
/// footwear, plus an accessory when the wardrobe has one.
/// </summary>
public static class DailyOutfitPicker
{
    /// <summary>Every daily outfit needs one item from each of these.</summary>
    public static readonly ItemCategory[] RequiredCategories =
        [ItemCategory.Top, ItemCategory.Bottom, ItemCategory.Footwear];

    /// <summary>
    /// Chooses one item per category.
    /// <list type="bullet">
    /// <item>Items in the user's preferred styles come first (US07). If none of them is in a
    /// category, any item in that category can be used, so the outfit is still complete.</item>
    /// <item>Within those, items worn least recently (or never) come first, so more of the
    /// wardrobe gets used.</item>
    /// <item>Remaining ties are broken by a value made from the user, the date and the item,
    /// so the choice is the same all day but changes from one day to the next.</item>
    /// </list>
    /// </summary>
    /// <param name="lastWorn">The last date each item was worn; items never worn are left out.</param>
    /// <param name="excludeItemIds">Optional item IDs to avoid (e.g. from a replaced outfit in US41).</param>
    /// <returns>The chosen items, or the required categories the wardrobe has no item in.</returns>
    public static (IReadOnlyList<ClothingItem> Items, IReadOnlyList<ItemCategory> Missing) Pick(
        IReadOnlyCollection<ClothingItem> wardrobe,
        IReadOnlyCollection<ItemStyle> preferredStyles,
        IReadOnlyDictionary<int, DateOnly> lastWorn,
        int userId,
        DateOnly date,
        IReadOnlyCollection<int>? excludeItemIds = null)
    {
        var missing = RequiredCategories
            .Where(c => wardrobe.All(i => i.Category != c))
            .ToList();
        if (missing.Count > 0)
        {
            return ([], missing);
        }

        var preferred = wardrobe.AsQueryable().WhereMatchesPreferredStyles(preferredStyles).ToList();

        var chosen = new List<ClothingItem>();
        foreach (var category in Enum.GetValues<ItemCategory>())
        {
            var candidates = preferred
                .Where(i => i.Category == category && !(excludeItemIds?.Contains(i.Id) ?? false))
                .ToList();
            if (candidates.Count == 0)
            {
                candidates = wardrobe
                    .Where(i => i.Category == category && !(excludeItemIds?.Contains(i.Id) ?? false))
                    .ToList();
            }
            // Fall back to original candidates if all items in this category were excluded
            if (candidates.Count == 0)
            {
                candidates = preferred.Where(i => i.Category == category).ToList();
                if (candidates.Count == 0)
                {
                    candidates = wardrobe.Where(i => i.Category == category).ToList();
                }
            }
            if (candidates.Count == 0)
            {
                continue; // Only an optional category (accessories) can be empty here.
            }

            chosen.Add(candidates
                .OrderBy(i => lastWorn.TryGetValue(i.Id, out var worn) ? worn : DateOnly.MinValue)
                .ThenBy(i => DailyOrder(userId, date, i.Id))
                .ThenBy(i => i.Id)
                .First());
        }

        return (chosen, []);
    }

    // A stable mix of the three numbers (string.GetHashCode changes between runs, so it is not used).
    private static uint DailyOrder(int userId, DateOnly date, int itemId)
    {
        unchecked
        {
            var h = 2166136261u;
            foreach (var n in new[] { userId, date.DayNumber, itemId })
            {
                h = (h ^ (uint)n) * 16777619u;
                h ^= h >> 15;
            }
            return h;
        }
    }
}
