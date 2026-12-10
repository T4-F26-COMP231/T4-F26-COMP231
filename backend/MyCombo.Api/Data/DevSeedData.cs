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

        // Keep the frontend's 30 sample items available from the API during local development.
        // US17 TSK02 – Every pattern is one of the app's fixed patterns, so each item can be edited and saved in the app.
        var sampleItems = new (string Name, ItemCategory Category, string Colour, string Pattern, ItemFit Fit)[]
        {
            ("White Cotton T-Shirt", ItemCategory.Top, "White", "Solid", ItemFit.Regular),
            ("Blue Denim Jeans", ItemCategory.Bottom, "Blue", "Solid", ItemFit.Slim),
            ("Black Graphic Hoodie", ItemCategory.Top, "Black", "Solid", ItemFit.Loose),
            ("Grey Sweatpants", ItemCategory.Bottom, "Grey", "Solid", ItemFit.Loose),
            ("White Running Shoes", ItemCategory.Footwear, "White", "Solid", ItemFit.Regular),
            ("Red Plaid Flannel Shirt", ItemCategory.Top, "Red", "Plaid", ItemFit.Regular),
            ("Black Canvas Sneakers", ItemCategory.Footwear, "Black", "Solid", ItemFit.Regular),
            ("Denim Jacket", ItemCategory.Top, "Blue", "Solid", ItemFit.Loose),
            ("Navy Work Polo", ItemCategory.Top, "Navy", "Solid", ItemFit.Regular),
            ("Black Cargo Pants", ItemCategory.Bottom, "Black", "Solid", ItemFit.Loose),
            ("Steel-Toe Work Boots", ItemCategory.Footwear, "Brown", "Solid", ItemFit.Regular),
            ("Grey Work Shirt", ItemCategory.Top, "Grey", "Solid", ItemFit.Regular),
            ("Khaki Work Pants", ItemCategory.Bottom, "Tan", "Solid", ItemFit.Regular),
            ("Black Utility Jacket", ItemCategory.Top, "Black", "Solid", ItemFit.Loose),
            ("Black Leather Work Belt", ItemCategory.Accessory, "Black", "Solid", ItemFit.Regular),
            ("Light Blue Dress Shirt", ItemCategory.Top, "Light Blue", "Solid", ItemFit.Slim),
            ("Charcoal Dress Pants", ItemCategory.Bottom, "Charcoal", "Solid", ItemFit.Slim),
            ("Brown Leather Loafers", ItemCategory.Footwear, "Brown", "Solid", ItemFit.Regular),
            ("Navy Striped Sweater", ItemCategory.Top, "Navy", "Stripes", ItemFit.Regular),
            ("Brown Leather Dress Belt", ItemCategory.Accessory, "Brown", "Solid", ItemFit.Regular),
            ("Green Cotton T-Shirt", ItemCategory.Top, "Green", "Solid", ItemFit.Regular),
            ("Purple Casual Pants", ItemCategory.Bottom, "Purple", "Solid", ItemFit.Regular),
            ("Yellow Polo Shirt", ItemCategory.Top, "Yellow", "Solid", ItemFit.Regular),
            ("Orange Sneakers", ItemCategory.Footwear, "Orange", "Solid", ItemFit.Regular),
            ("Pink Casual Shirt", ItemCategory.Top, "Pink", "Solid", ItemFit.Regular),
            ("Olive Cargo Pants", ItemCategory.Bottom, "Olive", "Solid", ItemFit.Loose),
            ("Burgundy Loafers", ItemCategory.Footwear, "Burgundy", "Solid", ItemFit.Regular),
            ("Multicolour Scarf", ItemCategory.Accessory, "Multicolour", "Stripes", ItemFit.Regular),
            ("Beige Chino Pants", ItemCategory.Bottom, "Beige", "Solid", ItemFit.Regular),
            ("Red Baseball Cap", ItemCategory.Accessory, "Red", "Solid", ItemFit.Regular),
        };

        db.ClothingItems.AddRange(sampleItems.Select(sample => new ClothingItem
        {
            User = alex,
            Name = sample.Name,
            Category = sample.Category,
            Colour = sample.Colour,
            Pattern = sample.Pattern,
            Fit = sample.Fit,
            Formality = ItemFormality.Casual,
        }));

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
