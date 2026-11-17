using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US02 – TSK02: wardrobe summary and account shortcut on the Home Dashboard.
public class DashboardSummaryApiTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task Summary_ShowsAccountDetailsItemCountsAndSavedOutfits()
    {
        int userId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = NewUser("Riley Chen");
            var other = NewUser("Other");
            var shirt = NewItem(user, "Shirt", ItemCategory.Top);
            var tee = NewItem(user, "Tee", ItemCategory.Top);
            var jeans = NewItem(user, "Jeans", ItemCategory.Bottom);
            var boots = NewItem(user, "Boots", ItemCategory.Footwear);
            db.Users.AddRange(user, other);
            db.ClothingItems.AddRange(shirt, tee, jeans, boots, NewItem(other, "Not mine", ItemCategory.Top));
            db.Outfits.Add(new Outfit
            {
                User = user,
                Name = "Weekend",
                Items = [new OutfitItem { ClothingItem = tee }, new OutfitItem { ClothingItem = jeans }],
            });
            await db.SaveChangesAsync();
            userId = user.Id;
        }

        var response = await _client.GetAsync($"/api/users/{userId}/dashboard/summary");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var summary = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(userId, summary.GetProperty("userId").GetInt32());
        Assert.Equal("Riley Chen", summary.GetProperty("displayName").GetString());
        Assert.StartsWith("riley chen-", summary.GetProperty("email").GetString());
        Assert.Equal(4, summary.GetProperty("totalItems").GetInt32());
        Assert.Equal(1, summary.GetProperty("savedOutfits").GetInt32());
        // Every category is listed in wardrobe order, including empty ones.
        Assert.Equal(
            [("Top", 2), ("Bottom", 1), ("Footwear", 1), ("Accessory", 0)],
            ByCategory(summary));
    }

    [Fact]
    public async Task Summary_ForANewUser_ShowsAnEmptyWardrobe()
    {
        int userId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = NewUser("New user");
            db.Users.Add(user);
            await db.SaveChangesAsync();
            userId = user.Id;
        }

        var summary = await _client.GetFromJsonAsync<JsonElement>($"/api/users/{userId}/dashboard/summary");

        Assert.Equal(0, summary.GetProperty("totalItems").GetInt32());
        Assert.Equal(0, summary.GetProperty("savedOutfits").GetInt32());
        Assert.All(ByCategory(summary), c => Assert.Equal(0, c.Count));
        Assert.Equal(4, ByCategory(summary).Count);
    }

    [Fact]
    public async Task Summary_ForUnknownUser_Returns404()
    {
        var response = await _client.GetAsync("/api/users/999999/dashboard/summary");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    private static List<(string Category, int Count)> ByCategory(JsonElement summary) =>
        summary.GetProperty("itemsByCategory").EnumerateArray()
            .Select(c => (c.GetProperty("category").GetString()!, c.GetProperty("count").GetInt32()))
            .ToList();

    private static User NewUser(string name) =>
        new() { DisplayName = name, Email = $"{name.ToLowerInvariant()}-{Guid.NewGuid():N}@example.com" };

    private static ClothingItem NewItem(User user, string name, ItemCategory category) =>
        new() { User = user, Name = name, Category = category };
}
