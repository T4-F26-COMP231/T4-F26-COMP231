using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US58 – As a Wardrobe Optimizer, I want to delete a saved outfit I no longer wear so that my saved list stays useful.
//
// Acceptance test (Test 1): Delete a saved outfit and confirm.
// Expected outcome: The outfit is removed from the list and its items remain in the wardrobe.
//
// Pressing Delete in the edit screen's confirmation dialog sends DELETE /api/users/{userId}/outfits/{outfitId}.
// The saved list comes from GET /api/users/{userId}/outfits and the wardrobe from GET /api/wardrobe?userId={userId}.
public class US58AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task DeleteASavedOutfitAndConfirm_TheOutfitLeavesTheListAndItsItemsStayInTheWardrobe()
    {
        // A user with 7 items and two saved outfits.
        int userId, mondayOfficeId;
        List<int> wardrobeIds;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = NewUser("Riley");
            var shirt = NewItem(user, "White oxford shirt", ItemCategory.Top);
            var tee = NewItem(user, "Grey crew-neck tee", ItemCategory.Top);
            var chinos = NewItem(user, "Navy chinos", ItemCategory.Bottom);
            var jeans = NewItem(user, "Dark jeans", ItemCategory.Bottom);
            var loafers = NewItem(user, "Brown loafers", ItemCategory.Footwear);
            var sneakers = NewItem(user, "White sneakers", ItemCategory.Footwear);
            var belt = NewItem(user, "Brown leather belt", ItemCategory.Accessory);
            var mondayOffice = NewOutfit(user, "Monday office", 2, shirt, chinos, loafers, belt);
            db.Users.Add(user);
            db.Outfits.AddRange(mondayOffice, NewOutfit(user, "Weekend errands", 1, tee, jeans, sneakers));
            await db.SaveChangesAsync();

            userId = user.Id;
            mondayOfficeId = mondayOffice.Id;
            wardrobeIds = [shirt.Id, tee.Id, chinos.Id, jeans.Id, loafers.Id, sneakers.Id, belt.Id];
        }

        // Both outfits are in the saved list, newest first.
        Assert.Equal(["Weekend errands", "Monday office"], (await SavedOutfitsAsync(userId)).Select(o => o.Name));

        // Delete "Monday office" and confirm.
        var response = await _client.DeleteAsync($"/api/users/{userId}/outfits/{mondayOfficeId}");
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        // The outfit is removed from the list, and the other outfit keeps its items.
        var listed = Assert.Single(await SavedOutfitsAsync(userId));
        Assert.Equal("Weekend errands", listed.Name);
        Assert.Equal(["Grey crew-neck tee", "Dark jeans", "White sneakers"], listed.Items);

        // All 7 items remain in the wardrobe, the 4 from "Monday office" included.
        Assert.Equal(wardrobeIds.Order(), (await WardrobeItemIdsAsync(userId)).Order());
    }

    [Fact]
    public async Task DeleteAnOutfitThatSharesItems_TheOtherOutfitKeepsThem()
    {
        // Two saved outfits that share the White oxford shirt and the Brown loafers.
        int userId, mondayOfficeId;
        List<int> wardrobeIds;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = NewUser("Jordan");
            var shirt = NewItem(user, "White oxford shirt", ItemCategory.Top);
            var chinos = NewItem(user, "Navy chinos", ItemCategory.Bottom);
            var jeans = NewItem(user, "Dark jeans", ItemCategory.Bottom);
            var loafers = NewItem(user, "Brown loafers", ItemCategory.Footwear);
            var belt = NewItem(user, "Brown leather belt", ItemCategory.Accessory);
            var mondayOffice = NewOutfit(user, "Monday office", 2, shirt, chinos, loafers, belt);
            db.Users.Add(user);
            db.Outfits.AddRange(mondayOffice, NewOutfit(user, "Dinner out", 1, shirt, jeans, loafers));
            await db.SaveChangesAsync();

            userId = user.Id;
            mondayOfficeId = mondayOffice.Id;
            wardrobeIds = [shirt.Id, chinos.Id, jeans.Id, loafers.Id, belt.Id];
        }

        // Delete "Monday office" and confirm.
        var response = await _client.DeleteAsync($"/api/users/{userId}/outfits/{mondayOfficeId}");
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        // "Dinner out" still has the shirt and the loafers.
        var listed = Assert.Single(await SavedOutfitsAsync(userId));
        Assert.Equal("Dinner out", listed.Name);
        Assert.Equal(["White oxford shirt", "Dark jeans", "Brown loafers"], listed.Items);

        // All 5 items remain in the wardrobe.
        Assert.Equal(wardrobeIds.Order(), (await WardrobeItemIdsAsync(userId)).Order());
    }

    /// <summary>The saved list the Outfits tab shows, with the item names of each outfit in outfit order.</summary>
    private async Task<List<(string Name, List<string> Items)>> SavedOutfitsAsync(int userId)
    {
        var response = await _client.GetAsync($"/api/users/{userId}/outfits");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var outfits = await response.Content.ReadFromJsonAsync<JsonElement>();
        return outfits.EnumerateArray()
            .Select(o => (
                Name: o.GetProperty("name").GetString()!,
                Items: o.GetProperty("items").EnumerateArray().Select(i => i.GetProperty("name").GetString()!).ToList()))
            .ToList();
    }

    /// <summary>The IDs of the items in the user's wardrobe.</summary>
    private async Task<List<int>> WardrobeItemIdsAsync(int userId)
    {
        var items = await _client.GetFromJsonAsync<JsonElement>($"/api/wardrobe?userId={userId}");
        return items.EnumerateArray().Select(i => i.GetProperty("id").GetInt32()).ToList();
    }

    private static User NewUser(string name) =>
        new() { DisplayName = name, Email = $"{name.ToLowerInvariant()}-{Guid.NewGuid():N}@example.com" };

    private static ClothingItem NewItem(User user, string name, ItemCategory category) =>
        new() { User = user, Name = name, Category = category };

    private static Outfit NewOutfit(User user, string name, int daysAgo, params ClothingItem[] items) => new()
    {
        User = user,
        Name = name,
        CreatedAt = DateTime.UtcNow.AddDays(-daysAgo),
        Items = items.Select(i => new OutfitItem { ClothingItem = i }).ToList(),
    };
}
