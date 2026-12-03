using MyCombo.Api.Models;

namespace MyCombo.Api.Data;

/// <summary>
/// Sample accounts for local development, used only with the in-memory database.
/// </summary>
public static class DevSeedData
{
    public static void Seed(AppDbContext db)
    {
        if (db.Users.Any())
        {
            return;
        }

        var alex = new User { DisplayName = "Alex Morgan", Email = "alex@example.com", Role = UserRole.User };

        db.Users.AddRange(
            alex,
            new User { DisplayName = "Sam Lee", Email = "sam@example.com", Role = UserRole.Support, Permissions = DefaultPermissions(UserRole.Support) },
            new User { DisplayName = "Jordan Patel", Email = "jordan@example.com", Role = UserRole.Admin, Permissions = DefaultPermissions(UserRole.Admin) },
            new User { DisplayName = "Chris Wong", Email = "chris@example.com", Role = UserRole.User });

        // A small wardrobe and two saved outfits for Alex (US31 Saved Outfits grid).
        ClothingItem Item(string name, ItemCategory category, ItemStyle style, string colour, ItemFormality formality, bool isWaterproof) =>
            new()
            {
                User = alex,
                Name = name,
                Category = category,
                Style = style,
                Colour = colour,
                Pattern = "Solid",
                Fit = ItemFit.Regular,
                Formality = formality,
                IsWaterproof = isWaterproof,
            };

        var oxford = Item("White oxford shirt", ItemCategory.Top, ItemStyle.SmartCasual, "White", ItemFormality.BusinessCasual, true);
        var tee = Item("Grey crew-neck tee", ItemCategory.Top, ItemStyle.Minimal, "Grey", ItemFormality.Casual, false);
        var chinos = Item("Navy chinos", ItemCategory.Bottom, ItemStyle.SmartCasual, "Navy", ItemFormality.BusinessCasual, true);
        var jeans = Item("Dark jeans", ItemCategory.Bottom, ItemStyle.Minimal, "Black", ItemFormality.Casual, false);
        var loafers = Item("Brown loafers", ItemCategory.Footwear, ItemStyle.SmartCasual, "Brown", ItemFormality.BusinessCasual, false);
        var sneakers = Item("White sneakers", ItemCategory.Footwear, ItemStyle.Minimal, "White", ItemFormality.Casual, true);
        var belt = Item("Brown leather belt", ItemCategory.Accessory, ItemStyle.Classic, "Brown", ItemFormality.Casual, false);
        var watch = Item("Waterproof watch", ItemCategory.Accessory, ItemStyle.Classic, "Silver", ItemFormality.Casual, true);
        db.ClothingItems.AddRange(oxford, tee, chinos, jeans, loafers, sneakers, belt, watch);

        Outfit SavedOutfit(string name, string? tag, int daysAgo, params ClothingItem[] items) => new()
        {
            User = alex,
            Name = name,
            Tag = tag,
            CreatedAt = DateTime.UtcNow.AddDays(-daysAgo),
            Items = items.Select(i => new OutfitItem { ClothingItem = i }).ToList(),
        };

        db.Outfits.AddRange(
            SavedOutfit("Monday office", "work", 2, oxford, chinos, loafers, belt),
            SavedOutfit("Weekend errands", null, 1, tee, jeans, sneakers));

        db.SaveChanges();
    }

    // Staff accounts start with every permission their role can hold (US82).
    private static List<UserPermission> DefaultPermissions(UserRole role) =>
        RolePermissions.For(role).Select(p => new UserPermission { Permission = p }).ToList();
}
