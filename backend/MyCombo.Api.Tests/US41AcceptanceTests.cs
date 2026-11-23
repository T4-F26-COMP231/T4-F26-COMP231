using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US41 – As a Regular User, I want to replace today's outfit on the Home Dashboard with a new suggestion
// so that I get another option when I do not like it.
//
// Acceptance test (Test 1): Select the replace suggestion / regenerate button on the Home Dashboard.
// Expected outcome: Today's outfit recommendation is replaced with a new combination from the user's wardrobe,
// and the new outfit is saved as today's cached outfit.
public class US41AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.UtcNow);

    [Fact]
    public async Task ReplaceDailyOutfit_ReturnsANewOptionAndCachesItForToday()
    {
        // A user with multiple options in their wardrobe (2 tops, 2 bottoms, 2 footwear, 1 accessory)
        int userId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = NewUser("Morgan Reed");
            db.Users.Add(user);
            db.ClothingItems.AddRange(
                NewItem(user, "White oxford shirt", ItemCategory.Top),
                NewItem(user, "Grey crew-neck tee", ItemCategory.Top),
                NewItem(user, "Navy chinos", ItemCategory.Bottom),
                NewItem(user, "Dark jeans", ItemCategory.Bottom),
                NewItem(user, "Brown loafers", ItemCategory.Footwear),
                NewItem(user, "White sneakers", ItemCategory.Footwear),
                NewItem(user, "Leather belt", ItemCategory.Accessory));
            await db.SaveChangesAsync();
            userId = user.Id;
        }

        // 1. Initial daily outfit recommendation on app launch
        var initialResponse = await _client.GetAsync($"/api/users/{userId}/dashboard/daily-outfit?date={Today:yyyy-MM-dd}");
        Assert.Equal(HttpStatusCode.OK, initialResponse.StatusCode);
        var initialOutfit = await initialResponse.Content.ReadFromJsonAsync<JsonElement>();
        var initialItemIds = ItemIds(initialOutfit);
        Assert.NotEmpty(initialItemIds);

        // 2. User does not like it and selects "Replace Suggestion"
        var replaceResponse = await _client.PostAsync($"/api/users/{userId}/dashboard/daily-outfit/replace?date={Today:yyyy-MM-dd}", null);
        Assert.Equal(HttpStatusCode.OK, replaceResponse.StatusCode);
        var replacedOutfit = await replaceResponse.Content.ReadFromJsonAsync<JsonElement>();
        var replacedItemIds = ItemIds(replacedOutfit);

        // A new option is provided: the replaced outfit has different items from the initial outfit
        Assert.NotEqual(initialItemIds, replacedItemIds);
        Assert.Empty(replacedOutfit.GetProperty("missingCategories").EnumerateArray());

        var initialCategories = CategoryMap(initialOutfit);
        var replacedCategories = CategoryMap(replacedOutfit);

        // For each category that had multiple candidates, a different item was picked
        Assert.NotEqual(initialCategories["Top"], replacedCategories["Top"]);
        Assert.NotEqual(initialCategories["Bottom"], replacedCategories["Bottom"]);
        Assert.NotEqual(initialCategories["Footwear"], replacedCategories["Footwear"]);

        // 3. Re-querying the daily outfit returns the newly replaced outfit (it is now cached for the day)
        var cachedResponse = await _client.GetAsync($"/api/users/{userId}/dashboard/daily-outfit?date={Today:yyyy-MM-dd}");
        Assert.Equal(HttpStatusCode.OK, cachedResponse.StatusCode);
        var cachedOutfit = await cachedResponse.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(replacedItemIds, ItemIds(cachedOutfit));
    }

    [Fact]
    public async Task ReplaceDailyOutfit_MultipleReplacements_ContinueToProvideValidOptions()
    {
        var userId = await AddUserWithFullWardrobeAsync("Taylor Swift");

        var first = await GetDailyOutfitAsync(userId);
        var second = await ReplaceDailyOutfitAsync(userId);
        var third = await ReplaceDailyOutfitAsync(userId);

        Assert.NotEqual(ItemIds(first), ItemIds(second));
        Assert.NotEqual(ItemIds(second), ItemIds(third));
        Assert.Empty(third.GetProperty("missingCategories").EnumerateArray());
    }

    [Fact]
    public async Task ReplaceDailyOutfit_WithSingleItemPerCategory_StillReturnsCompleteOutfit()
    {
        // A user who only has 1 top, 1 bottom, 1 footwear
        int userId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = NewUser("Minimal User");
            db.Users.Add(user);
            db.ClothingItems.AddRange(
                NewItem(user, "Solo Shirt", ItemCategory.Top),
                NewItem(user, "Solo Pants", ItemCategory.Bottom),
                NewItem(user, "Solo Shoes", ItemCategory.Footwear));
            await db.SaveChangesAsync();
            userId = user.Id;
        }

        var initial = await GetDailyOutfitAsync(userId);
        Assert.Equal(3, ItemIds(initial).Count);

        // Replacing should not fail or leave categories missing when alternatives don't exist
        var replaced = await ReplaceDailyOutfitAsync(userId);
        Assert.Equal(3, ItemIds(replaced).Count);
        Assert.Empty(replaced.GetProperty("missingCategories").EnumerateArray());
    }

    [Fact]
    public async Task ReplaceDailyOutfit_WithIncompleteWardrobe_IdentifiesMissingCategories()
    {
        int userId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = NewUser("Incomplete Wardrobe");
            db.Users.Add(user);
            db.ClothingItems.AddRange(
                NewItem(user, "Just a shirt", ItemCategory.Top),
                NewItem(user, "Just pants", ItemCategory.Bottom));
            await db.SaveChangesAsync();
            userId = user.Id;
        }

        var response = await _client.PostAsync($"/api/users/{userId}/dashboard/daily-outfit/replace?date={Today:yyyy-MM-dd}", null);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Empty(body.GetProperty("items").EnumerateArray());
        Assert.Equal(["Footwear"], body.GetProperty("missingCategories").EnumerateArray().Select(c => c.GetString()));
    }

    [Fact]
    public async Task ReplaceDailyOutfit_ForUnknownUser_Returns404()
    {
        var response = await _client.PostAsync($"/api/users/999999/dashboard/daily-outfit/replace?date={Today:yyyy-MM-dd}", null);
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task ReplaceDailyOutfit_ForDateThatIsNotToday_Returns400()
    {
        var response = await _client.PostAsync($"/api/users/1/dashboard/daily-outfit/replace?date={Today.AddDays(3):yyyy-MM-dd}", null);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private async Task<JsonElement> GetDailyOutfitAsync(int userId)
    {
        var response = await _client.GetAsync($"/api/users/{userId}/dashboard/daily-outfit?date={Today:yyyy-MM-dd}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    private async Task<JsonElement> ReplaceDailyOutfitAsync(int userId)
    {
        var response = await _client.PostAsync($"/api/users/{userId}/dashboard/daily-outfit/replace?date={Today:yyyy-MM-dd}", null);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    private async Task<int> AddUserWithFullWardrobeAsync(string name)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = NewUser(name);
        db.Users.Add(user);
        db.ClothingItems.AddRange(
            NewItem(user, "Shirt A", ItemCategory.Top),
            NewItem(user, "Shirt B", ItemCategory.Top),
            NewItem(user, "Jeans A", ItemCategory.Bottom),
            NewItem(user, "Jeans B", ItemCategory.Bottom),
            NewItem(user, "Shoes A", ItemCategory.Footwear),
            NewItem(user, "Shoes B", ItemCategory.Footwear));
        await db.SaveChangesAsync();
        return user.Id;
    }

    private static List<int> ItemIds(JsonElement outfit) =>
        outfit.GetProperty("items").EnumerateArray().Select(i => i.GetProperty("id").GetInt32()).ToList();

    private static Dictionary<string, int> CategoryMap(JsonElement outfit) =>
        outfit.GetProperty("items").EnumerateArray()
            .ToDictionary(i => i.GetProperty("category").GetString()!, i => i.GetProperty("id").GetInt32());

    private static User NewUser(string name) =>
        new() { DisplayName = name, Email = $"{name.ToLowerInvariant().Replace(" ", "")}-{Guid.NewGuid():N}@example.com" };

    private static ClothingItem NewItem(User user, string name, ItemCategory category) =>
        new() { User = user, Name = name, Category = category };
}
