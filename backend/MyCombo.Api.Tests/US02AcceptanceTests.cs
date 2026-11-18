using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US02 – As a Regular User, I can view my Home Dashboard upon launching the app so that I can
// immediately see my daily outfit recommendation, my wardrobe, and account details.
//
// Acceptance test (Test 1): Launch the application while logged into a valid user account.
// Expected outcome: The system successfully displays the Home Dashboard showing the daily outfit
// recommendation, wardrobe summary, and account information.
// Note: Ensure fast load times upon app launch.
//
// On launch the Home Dashboard loads two things from the API: the daily outfit (TSK03) and the
// wardrobe summary with the account shortcut (TSK02). These tests make the same requests.
public class US02AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.UtcNow);

    [Fact]
    public async Task LaunchTheAppAsAValidUser_DashboardShowsDailyOutfitWardrobeSummaryAndAccount()
    {
        // A user with a wardrobe and a saved outfit, plus another user whose items must not appear.
        int userId;
        HashSet<int> wardrobeIds;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = NewUser("Riley Chen");
            var other = NewUser("Other");
            db.Users.AddRange(user, other);

            var shirt = NewItem(user, "White oxford shirt", ItemCategory.Top);
            var tee = NewItem(user, "Grey tee", ItemCategory.Top);
            var chinos = NewItem(user, "Navy chinos", ItemCategory.Bottom);
            var loafers = NewItem(user, "Brown loafers", ItemCategory.Footwear);
            var sneakers = NewItem(user, "White sneakers", ItemCategory.Footwear);
            var watch = NewItem(user, "Silver watch", ItemCategory.Accessory);
            db.ClothingItems.AddRange(shirt, tee, chinos, loafers, sneakers, watch,
                NewItem(other, "Red hoodie", ItemCategory.Top));
            db.Outfits.Add(new Outfit
            {
                User = user,
                Name = "Monday office",
                Items = [new OutfitItem { ClothingItem = shirt }, new OutfitItem { ClothingItem = chinos }, new OutfitItem { ClothingItem = loafers }],
            });
            await db.SaveChangesAsync();

            userId = user.Id;
            wardrobeIds = [shirt.Id, tee.Id, chinos.Id, loafers.Id, sneakers.Id, watch.Id];
        }

        // Launch the app: the dashboard loads its data.
        var (outfit, summary) = await LaunchDashboardAsync(userId);

        // Daily outfit recommendation: a complete outfit for today from this user's wardrobe.
        Assert.Equal(Today.ToString("yyyy-MM-dd"), outfit.GetProperty("date").GetString());
        var items = outfit.GetProperty("items").EnumerateArray().ToList();
        Assert.Equal(["Top", "Bottom", "Footwear", "Accessory"], items.Select(i => i.GetProperty("category").GetString()));
        Assert.All(items, i => Assert.Contains(i.GetProperty("id").GetInt32(), wardrobeIds));
        Assert.All(items, i => Assert.False(string.IsNullOrEmpty(i.GetProperty("name").GetString())));
        Assert.Empty(outfit.GetProperty("missingCategories").EnumerateArray());

        // Wardrobe summary: item counts per category and saved outfits.
        Assert.Equal(6, summary.GetProperty("totalItems").GetInt32());
        Assert.Equal(
            [("Top", 2), ("Bottom", 1), ("Footwear", 2), ("Accessory", 1)],
            summary.GetProperty("itemsByCategory").EnumerateArray()
                .Select(c => (c.GetProperty("category").GetString(), c.GetProperty("count").GetInt32())));
        Assert.Equal(1, summary.GetProperty("savedOutfits").GetInt32());

        // Account information.
        Assert.Equal(userId, summary.GetProperty("userId").GetInt32());
        Assert.Equal("Riley Chen", summary.GetProperty("displayName").GetString());
        Assert.StartsWith("riley chen-", summary.GetProperty("email").GetString());
    }

    [Fact]
    public async Task LaunchTheAppAgainTheSameDay_DashboardShowsTheSameOutfitAndLoadsQuickly()
    {
        var userId = await AddUserWithWardrobeAsync("Sam Rivera");

        var (first, _) = await LaunchDashboardAsync(userId);

        // Relaunch: today's outfit comes from the cache, so it is the same and loads fast.
        var stopwatch = Stopwatch.StartNew();
        var (second, summary) = await LaunchDashboardAsync(userId);
        stopwatch.Stop();

        Assert.Equal(ItemIds(first), ItemIds(second));
        Assert.Equal("Sam Rivera", summary.GetProperty("displayName").GetString());
        Assert.True(stopwatch.Elapsed < TimeSpan.FromSeconds(1),
            $"The dashboard took {stopwatch.ElapsedMilliseconds} ms to load.");
    }

    [Fact]
    public async Task LaunchTheAppAsANewUser_DashboardLoadsAndShowsWhatToAdd()
    {
        int userId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = NewUser("Jamie Fox");
            db.Users.Add(user);
            await db.SaveChangesAsync();
            userId = user.Id;
        }

        var (outfit, summary) = await LaunchDashboardAsync(userId);

        // No outfit yet; the dashboard is told which categories to add first.
        Assert.Empty(outfit.GetProperty("items").EnumerateArray());
        Assert.Equal(["Top", "Bottom", "Footwear"],
            outfit.GetProperty("missingCategories").EnumerateArray().Select(c => c.GetString()));

        // The wardrobe summary and account details still show.
        Assert.Equal(0, summary.GetProperty("totalItems").GetInt32());
        Assert.Equal(0, summary.GetProperty("savedOutfits").GetInt32());
        Assert.Equal("Jamie Fox", summary.GetProperty("displayName").GetString());
    }

    /// <summary>The requests the Home Dashboard makes when the app opens, sent together.</summary>
    private async Task<(JsonElement Outfit, JsonElement Summary)> LaunchDashboardAsync(int userId)
    {
        var outfitTask = _client.GetAsync($"/api/users/{userId}/dashboard/daily-outfit?date={Today:yyyy-MM-dd}");
        var summaryTask = _client.GetAsync($"/api/users/{userId}/dashboard/summary");
        var outfitResponse = await outfitTask;
        var summaryResponse = await summaryTask;

        Assert.Equal(HttpStatusCode.OK, outfitResponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, summaryResponse.StatusCode);
        return (await outfitResponse.Content.ReadFromJsonAsync<JsonElement>(),
                await summaryResponse.Content.ReadFromJsonAsync<JsonElement>());
    }

    private async Task<int> AddUserWithWardrobeAsync(string name)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = NewUser(name);
        db.Users.Add(user);
        db.ClothingItems.AddRange(
            NewItem(user, "Shirt", ItemCategory.Top),
            NewItem(user, "Tee", ItemCategory.Top),
            NewItem(user, "Jeans", ItemCategory.Bottom),
            NewItem(user, "Chinos", ItemCategory.Bottom),
            NewItem(user, "Boots", ItemCategory.Footwear));
        await db.SaveChangesAsync();
        return user.Id;
    }

    private static List<int> ItemIds(JsonElement outfit) =>
        outfit.GetProperty("items").EnumerateArray().Select(i => i.GetProperty("id").GetInt32()).ToList();

    private static User NewUser(string name) =>
        new() { DisplayName = name, Email = $"{name.ToLowerInvariant()}-{Guid.NewGuid():N}@example.com" };

    private static ClothingItem NewItem(User user, string name, ItemCategory category) =>
        new() { User = user, Name = name, Category = category };
}
