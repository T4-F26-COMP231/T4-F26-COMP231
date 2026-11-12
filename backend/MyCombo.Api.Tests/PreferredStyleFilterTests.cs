using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Data;
using MyCombo.Api.Models;
using MyCombo.Api.Recommendations;

namespace MyCombo.Api.Tests;

// US07 – As a Regular User, I want to choose my preferred styles (for example, smart casual)
// so that suggested outfits match how I like to dress.
public class PreferredStyleFilterTests
{
    // A mixed wardrobe: every category has a smart casual item plus other styles and an untagged item.
    private static List<ClothingItem> MixedWardrobe() =>
    [
        Item(1, ItemCategory.Top, ItemStyle.SmartCasual),
        Item(2, ItemCategory.Top, ItemStyle.Classic),
        Item(3, ItemCategory.Top, null),
        Item(4, ItemCategory.Bottom, ItemStyle.SmartCasual),
        Item(5, ItemCategory.Bottom, ItemStyle.Minimal),
        Item(6, ItemCategory.Footwear, ItemStyle.SmartCasual),
        Item(7, ItemCategory.Footwear, ItemStyle.Elegant),
        Item(8, ItemCategory.Accessory, ItemStyle.SmartCasual),
        Item(9, ItemCategory.Accessory, ItemStyle.Classic),
    ];

    private static ClothingItem Item(int id, ItemCategory category, ItemStyle? style) =>
        new() { Id = id, UserId = 1, Category = category, Style = style };

    private static List<ClothingItem> Filter(IReadOnlyCollection<ItemStyle>? preferred) =>
        MixedWardrobe().AsQueryable().WhereMatchesPreferredStyles(preferred).ToList();

    // Acceptance test (Table: US07 Test 1): select "Smart casual" as the only preferred
    // style and generate outfits. Expected: every suggested outfit is tagged smart casual.
    [Fact]
    public void SmartCasualOnly_EveryItemOfferedForOutfitsIsSmartCasual()
    {
        var items = Filter([ItemStyle.SmartCasual]);

        Assert.NotEmpty(items);
        Assert.All(items, i => Assert.Equal(ItemStyle.SmartCasual, i.Style));

        // A complete outfit (one item from each category) can still be built.
        Assert.Equal(Enum.GetValues<ItemCategory>().Order(), items.Select(i => i.Category).Distinct().Order());
    }

    [Fact]
    public void MultipleStyles_KeepsItemsMatchingAnySelectedStyle()
    {
        var items = Filter([ItemStyle.SmartCasual, ItemStyle.Classic]);

        Assert.Equal([1, 2, 4, 6, 8, 9], items.Select(i => i.Id).Order());
    }

    [Fact]
    public void NoPreferredStyles_KeepsWholeWardrobe()
    {
        Assert.Equal(MixedWardrobe().Count, Filter([]).Count);
        Assert.Equal(MixedWardrobe().Count, Filter(null).Count);
    }

    [Fact]
    public void ItemsWithoutStyleTag_AreLeftOutWhenAPreferenceIsSet()
    {
        var items = Filter([ItemStyle.SmartCasual, ItemStyle.Classic, ItemStyle.Minimal, ItemStyle.Elegant]);

        Assert.DoesNotContain(items, i => i.Style is null);
        Assert.Equal(MixedWardrobe().Count - 1, items.Count);
    }

    [Fact]
    public void StyleWithNoMatchingItems_ReturnsNoItems()
    {
        var wardrobe = MixedWardrobe().Where(i => i.Style != ItemStyle.Elegant).AsQueryable();

        Assert.Empty(wardrobe.WhereMatchesPreferredStyles([ItemStyle.Elegant]));
    }

    [Fact]
    public async Task WorksOnDatabaseQuery_AndOnlyForTheUsersWardrobe()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase($"PreferredStyle-{Guid.NewGuid()}")
            .Options;

        await using var db = new AppDbContext(options);
        db.Users.Add(new User { Id = 1, DisplayName = "Alex", Email = "alex@example.com" });
        db.ClothingItems.AddRange(MixedWardrobe());
        await db.SaveChangesAsync();

        var items = await db.ClothingItems
            .Where(i => i.UserId == 1)
            .WhereMatchesPreferredStyles([ItemStyle.SmartCasual])
            .ToListAsync();

        Assert.Equal([1, 4, 6, 8], items.Select(i => i.Id).Order());
    }
}
