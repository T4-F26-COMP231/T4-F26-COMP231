using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US31 – As a Regular User, I want to view the list of saved outfits.
//
// Acceptance test (Test 1): Navigate to the "Saved Outfits" section.
// Expected outcome: All previously saved combinations render correctly on screen.
public class US31AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task OpenSavedOutfits_AllPreviouslySavedCombinationsAreListedCorrectly()
    {
        // A user who has saved three outfits from their wardrobe, plus another
        // user's outfit that must not appear.
        int userId;
        Dictionary<string, (string? Tag, List<(string Name, string Category)> Items)> saved;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = NewUser("Riley");
            var other = NewUser("Other");
            db.Users.AddRange(user, other);

            var shirt = NewItem(user, "White oxford shirt", ItemCategory.Top);
            var tee = NewItem(user, "Grey tee", ItemCategory.Top);
            var chinos = NewItem(user, "Navy chinos", ItemCategory.Bottom);
            var jeans = NewItem(user, "Dark jeans", ItemCategory.Bottom);
            var loafers = NewItem(user, "Brown loafers", ItemCategory.Footwear);
            var sneakers = NewItem(user, "White sneakers", ItemCategory.Footwear);
            var watch = NewItem(user, "Silver watch", ItemCategory.Accessory);

            // The same item can be in more than one saved outfit.
            db.Outfits.AddRange(
                NewOutfit(user, "Monday office", "work", 3, shirt, chinos, loafers, watch),
                NewOutfit(user, "Weekend errands", null, 2, tee, jeans, sneakers),
                NewOutfit(user, "Dinner out", "evening", 1, shirt, jeans, loafers),
                NewOutfit(other, "Not mine", null, 0, NewItem(other, "Red hoodie", ItemCategory.Top)));
            await db.SaveChangesAsync();

            userId = user.Id;
            saved = new()
            {
                ["Monday office"] = ("work", [("White oxford shirt", "Top"), ("Navy chinos", "Bottom"), ("Brown loafers", "Footwear"), ("Silver watch", "Accessory")]),
                ["Weekend errands"] = (null, [("Grey tee", "Top"), ("Dark jeans", "Bottom"), ("White sneakers", "Footwear")]),
                ["Dinner out"] = ("evening", [("White oxford shirt", "Top"), ("Dark jeans", "Bottom"), ("Brown loafers", "Footwear")]),
            };
        }

        // Navigate to the Saved Outfits section.
        var response = await _client.GetAsync($"/api/users/{userId}/outfits");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var listed = (await response.Content.ReadFromJsonAsync<JsonElement>()).EnumerateArray().ToList();

        // Every previously saved combination is listed once, most recent first, and no one else's.
        Assert.Equal(["Dinner out", "Weekend errands", "Monday office"],
            listed.Select(o => o.GetProperty("name").GetString()));

        // Each card has what is needed to render it: name, tag, saved date and the exact items.
        foreach (var outfit in listed)
        {
            var (tag, items) = saved[outfit.GetProperty("name").GetString()!];

            Assert.True(outfit.GetProperty("id").GetInt32() > 0);
            Assert.Equal(tag, outfit.GetProperty("tag").GetString());
            Assert.True(outfit.GetProperty("createdAt").TryGetDateTime(out _), "Each outfit has a saved date.");

            var listedItems = outfit.GetProperty("items").EnumerateArray()
                .Select(i => (i.GetProperty("name").GetString()!, i.GetProperty("category").GetString()!))
                .ToList();
            Assert.Equal(items, listedItems);
        }
    }

    [Fact]
    public async Task OpenSavedOutfits_WithNothingSaved_ShowsEmptyList()
    {
        int userId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = NewUser("Empty");
            db.Users.Add(user);
            await db.SaveChangesAsync();
            userId = user.Id;
        }

        var listed = await _client.GetFromJsonAsync<JsonElement>($"/api/users/{userId}/outfits");

        Assert.Equal(JsonValueKind.Array, listed.ValueKind);
        Assert.Empty(listed.EnumerateArray());
    }

    private static User NewUser(string name) =>
        new() { DisplayName = name, Email = $"{name.ToLowerInvariant()}-{Guid.NewGuid():N}@example.com" };

    private static ClothingItem NewItem(User user, string name, ItemCategory category) =>
        new() { User = user, Name = name, Category = category };

    private static Outfit NewOutfit(User user, string name, string? tag, int daysAgo, params ClothingItem[] items) => new()
    {
        User = user,
        Name = name,
        Tag = tag,
        CreatedAt = DateTime.UtcNow.AddDays(-daysAgo),
        Items = items.Select(i => new OutfitItem { ClothingItem = i }).ToList(),
    };
}
