using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US53 – As a Wardrobe Optimizer, I want to see how many times each item has been worn so that I know which pieces I rely on.
//
// Acceptance test (Test 1): Open the usage report after logging a shirt as worn three times.
// Expected outcome: The shirt shows a wear count of 3.
//
// The usage report reads the counts with GET /api/users/{userId}/usage/wear-counts.
public class WearCountApiTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.UtcNow);

    [Fact]
    public async Task AShirtLoggedAsWornThreeTimes_HasAWearCountOf3()
    {
        var userId = await AddUserAsync("Riley", (user, add) =>
        {
            var shirt = NewItem(user, "White oxford shirt", colour: "White", photoUrl: "https://example.com/shirt.jpg");
            add(shirt);
            add(Worn(user, shirt, daysAgo: 9));
            add(Worn(user, shirt, daysAgo: 2));
            add(Worn(user, shirt, daysAgo: 5));
        });

        var counts = await GetWearCountsAsync(userId);

        var row = Assert.Single(counts);
        Assert.Equal("White oxford shirt", row.GetProperty("name").GetString());
        Assert.Equal(3, row.GetProperty("wearCount").GetInt32());

        // The last worn date is the latest of the three.
        Assert.Equal(Today.AddDays(-2).ToString("yyyy-MM-dd"), row.GetProperty("lastWornOn").GetString());

        // The row has what the list needs to show the item.
        Assert.True(row.GetProperty("itemId").GetInt32() > 0);
        Assert.Equal("Top", row.GetProperty("category").GetString());
        Assert.Equal("White", row.GetProperty("colour").GetString());
        Assert.Equal("https://example.com/shirt.jpg", row.GetProperty("photoUrl").GetString());
    }

    [Fact]
    public async Task ItemsAreListedFromLeastToMostWorn()
    {
        var userId = await AddUserAsync("Sam", (user, add) =>
        {
            AddItemWornTimes(user, add, "Worn five times", 5);
            AddItemWornTimes(user, add, "Never worn", 0);
            AddItemWornTimes(user, add, "Worn twice", 2);
            AddItemWornTimes(user, add, "Worn once", 1);
        });

        var counts = await GetWearCountsAsync(userId);

        Assert.Equal(["Never worn", "Worn once", "Worn twice", "Worn five times"], Names(counts));
        Assert.Equal([0, 1, 2, 5], WearCounts(counts));
    }

    [Fact]
    public async Task AnItemNeverWorn_HasACountOf0AndNoLastWornDate()
    {
        var userId = await AddUserAsync("Jamie", (user, add) => add(NewItem(user, "New jacket")));

        var counts = await GetWearCountsAsync(userId);

        var row = Assert.Single(counts);
        Assert.Equal(0, row.GetProperty("wearCount").GetInt32());
        Assert.Equal(JsonValueKind.Null, row.GetProperty("lastWornOn").ValueKind);
    }

    [Fact]
    public async Task ItemsWithTheSameCount_AreInNameOrder()
    {
        var userId = await AddUserAsync("Alexis", (user, add) =>
        {
            AddItemWornTimes(user, add, "Navy chinos", 1);
            AddItemWornTimes(user, add, "black belt", 1);
            AddItemWornTimes(user, add, "Brown loafers", 1);
        });

        var counts = await GetWearCountsAsync(userId);

        // Capital letters do not change the order.
        Assert.Equal(["black belt", "Brown loafers", "Navy chinos"], Names(counts));
    }

    [Fact]
    public async Task OnlyTheUsersOwnItemsAndWearsAreCounted()
    {
        var userId = await AddUserAsync("Morgan", (user, add) => AddItemWornTimes(user, add, "My shirt", 2));
        await AddUserAsync("Other", (other, add) => AddItemWornTimes(other, add, "Their hoodie", 4));

        var counts = await GetWearCountsAsync(userId);

        var row = Assert.Single(counts);
        Assert.Equal("My shirt", row.GetProperty("name").GetString());
        Assert.Equal(2, row.GetProperty("wearCount").GetInt32());
    }

    [Fact]
    public async Task AUserWithNoItems_GetsAnEmptyList()
    {
        var userId = await AddUserAsync("Casey");

        var counts = await GetWearCountsAsync(userId);

        Assert.Empty(counts);
    }

    [Fact]
    public async Task AnUnknownUser_GetsNotFound()
    {
        var response = await _client.GetAsync("/api/users/999999/usage/wear-counts");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // Usage reports must work smoothly for wardrobes of up to 500 items.
    [Fact]
    public async Task AWardrobeOf500Items_IsCountedInOneRequest()
    {
        var userId = await AddUserAsync("Taylor", (user, add) =>
        {
            for (var n = 1; n <= 500; n++)
            {
                // Item n is worn 0, 1, 2 or 3 times.
                AddItemWornTimes(user, add, $"Item {n:000}", n % 4);
            }
        });

        var stopwatch = Stopwatch.StartNew();
        var counts = await GetWearCountsAsync(userId);
        stopwatch.Stop();

        Assert.Equal(500, counts.Count);
        var wearCounts = WearCounts(counts);
        Assert.Equal(125, wearCounts.Count(c => c == 0));
        Assert.Equal(125, wearCounts.Count(c => c == 3));
        Assert.Equal(wearCounts.Order(), wearCounts);
        Assert.True(stopwatch.Elapsed < TimeSpan.FromSeconds(5),
            $"The request took {stopwatch.ElapsedMilliseconds} ms.");
    }

    /// <summary>The request the usage report sends to show the wear counts.</summary>
    private async Task<List<JsonElement>> GetWearCountsAsync(int userId)
    {
        var body = await _client.GetFromJsonAsync<JsonElement>($"/api/users/{userId}/usage/wear-counts");
        return body.EnumerateArray().ToList();
    }

    private static List<string?> Names(List<JsonElement> counts) =>
        counts.Select(c => c.GetProperty("name").GetString()).ToList();

    private static List<int> WearCounts(List<JsonElement> counts) =>
        counts.Select(c => c.GetProperty("wearCount").GetInt32()).ToList();

    /// <summary>Adds a user. The second argument can add items and wear log rows for that user.</summary>
    private async Task<int> AddUserAsync(string name, Action<User, Action<object>>? addData = null)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User { DisplayName = name, Email = $"{name.ToLowerInvariant()}-{Guid.NewGuid():N}@example.com" };
        db.Users.Add(user);
        addData?.Invoke(user, entity => db.Add(entity));
        await db.SaveChangesAsync();
        return user.Id;
    }

    /// <summary>Adds an item and logs it as worn on that many different days.</summary>
    private static void AddItemWornTimes(User user, Action<object> add, string name, int times)
    {
        var item = NewItem(user, name);
        add(item);
        for (var day = 1; day <= times; day++)
        {
            add(Worn(user, item, daysAgo: day));
        }
    }

    private static ClothingItem NewItem(User user, string name, string? colour = null, string? photoUrl = null) =>
        new() { User = user, Name = name, Category = ItemCategory.Top, Colour = colour, PhotoUrl = photoUrl };

    private static WearLogEntry Worn(User user, ClothingItem item, int daysAgo) =>
        new() { User = user, ClothingItem = item, WornOn = Today.AddDays(-daysAgo) };
}
