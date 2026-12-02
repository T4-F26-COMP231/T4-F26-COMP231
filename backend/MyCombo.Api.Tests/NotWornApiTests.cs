using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US52 – As a Wardrobe Optimizer, I want to see which items I have not worn in the last 30 days so that I can find underused clothing.
//
// Acceptance test (Test 1): Open the usage report with two items not worn in 30 days.
// Expected outcome: Exactly those two items are listed as underused.
//
// The usage report reads them with GET /api/users/{userId}/usage/not-worn.
public class NotWornApiTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.UtcNow);

    [Fact]
    public async Task TwoItemsNotWornIn30Days_ExactlyThoseTwoAreListed()
    {
        var userId = await AddUserAsync("Riley", (user, add) =>
        {
            AddItem(user, add, "Striped tee", addedDaysAgo: 90, wornDaysAgo: [50, 42]);
            AddItem(user, add, "Tan belt", addedDaysAgo: 60);
            AddItem(user, add, "Navy chinos", addedDaysAgo: 90, wornDaysAgo: [3]);
            AddItem(user, add, "Grey sweater", addedDaysAgo: 10);
        });

        var notWorn = await GetNotWornAsync(userId);

        Assert.Equal(["Striped tee", "Tan belt"], Names(notWorn));
    }

    [Fact]
    public async Task EachRow_HasWhatTheListNeedsToShowTheItem()
    {
        var userId = await AddUserAsync("Sam", (user, add) =>
        {
            AddItem(user, add, "Striped tee", addedDaysAgo: 90, wornDaysAgo: [50, 42], colour: "Navy", photoUrl: "https://example.com/tee.jpg");
            AddItem(user, add, "Tan belt", addedDaysAgo: 60, category: ItemCategory.Accessory, colour: "Tan");
        });

        var notWorn = await GetNotWornAsync(userId);

        Assert.Equal(2, notWorn.Count);

        // A worn item has its lifetime wear count, its last worn date and the days since then.
        var tee = notWorn[0];
        Assert.True(tee.GetProperty("itemId").GetInt32() > 0);
        Assert.Equal("Striped tee", tee.GetProperty("name").GetString());
        Assert.Equal("Top", tee.GetProperty("category").GetString());
        Assert.Equal("Navy", tee.GetProperty("colour").GetString());
        Assert.Equal("https://example.com/tee.jpg", tee.GetProperty("photoUrl").GetString());
        Assert.Equal(2, tee.GetProperty("wearCount").GetInt32());
        Assert.Equal(DateText(Today.AddDays(-42)), tee.GetProperty("lastWornOn").GetString());
        Assert.Equal(DateText(Today.AddDays(-90)), tee.GetProperty("addedOn").GetString());
        Assert.Equal(42, tee.GetProperty("daysNotWorn").GetInt32());

        // An item never worn has no last worn date, and its days count from the day it was added.
        var belt = notWorn[1];
        Assert.Equal("Tan belt", belt.GetProperty("name").GetString());
        Assert.Equal("Accessory", belt.GetProperty("category").GetString());
        Assert.Equal(0, belt.GetProperty("wearCount").GetInt32());
        Assert.Equal(JsonValueKind.Null, belt.GetProperty("lastWornOn").ValueKind);
        Assert.Equal(DateText(Today.AddDays(-60)), belt.GetProperty("addedOn").GetString());
        Assert.Equal(60, belt.GetProperty("daysNotWorn").GetInt32());
    }

    [Fact]
    public async Task AnItemWornExactly30DaysAgo_IsNotListed_AndOneWorn31DaysAgoIs()
    {
        var userId = await AddUserAsync("Jamie", (user, add) =>
        {
            AddItem(user, add, "Worn 30 days ago", addedDaysAgo: 100, wornDaysAgo: [30]);
            AddItem(user, add, "Worn 31 days ago", addedDaysAgo: 100, wornDaysAgo: [31]);
        });

        var notWorn = await GetNotWornAsync(userId);

        Assert.Equal(["Worn 31 days ago"], Names(notWorn));
    }

    [Fact]
    public async Task AnItemNeverWorn_IsListedOnlyWhenAddedMoreThan30DaysAgo()
    {
        var userId = await AddUserAsync("Alexis", (user, add) =>
        {
            AddItem(user, add, "Added 30 days ago", addedDaysAgo: 30);
            AddItem(user, add, "Added 31 days ago", addedDaysAgo: 31);
        });

        var notWorn = await GetNotWornAsync(userId);

        Assert.Equal(["Added 31 days ago"], Names(notWorn));
    }

    [Fact]
    public async Task ItemsWornLongestAgoComeFirst_ThenTheItemsNeverWorn()
    {
        var userId = await AddUserAsync("Morgan", (user, add) =>
        {
            AddItem(user, add, "Scarf", addedDaysAgo: 40);
            AddItem(user, add, "Polo", addedDaysAgo: 120, wornDaysAgo: [31]);
            AddItem(user, add, "Linen shirt", addedDaysAgo: 120, wornDaysAgo: [60]);
            AddItem(user, add, "Tan belt", addedDaysAgo: 100);
            AddItem(user, add, "Wool coat", addedDaysAgo: 120, wornDaysAgo: [90]);
            AddItem(user, add, "Chinos", addedDaysAgo: 120, wornDaysAgo: [45]);
            AddItem(user, add, "black jeans", addedDaysAgo: 120, wornDaysAgo: [60]);
        });

        var notWorn = await GetNotWornAsync(userId);

        // The two items worn 60 days ago are in name order, whatever their capital letters.
        Assert.Equal(["Wool coat", "black jeans", "Linen shirt", "Chinos", "Polo", "Tan belt", "Scarf"], Names(notWorn));
    }

    [Fact]
    public async Task OnlyTheUsersOwnItemsAreUsed()
    {
        var userId = await AddUserAsync("Casey", (user, add) => AddItem(user, add, "My old shirt", addedDaysAgo: 90, wornDaysAgo: [40]));
        await AddUserAsync("Other", (other, add) => AddItem(other, add, "Their old hoodie", addedDaysAgo: 90, wornDaysAgo: [50]));

        var notWorn = await GetNotWornAsync(userId);

        Assert.Equal(["My old shirt"], Names(notWorn));
    }

    [Fact]
    public async Task AUserWhoseItemsWereAllWornOrAddedRecently_GetsAnEmptyList()
    {
        var userId = await AddUserAsync("Taylor", (user, add) =>
        {
            AddItem(user, add, "Worn yesterday", addedDaysAgo: 90, wornDaysAgo: [1]);
            AddItem(user, add, "Added last week", addedDaysAgo: 7);
        });

        // No date is sent, so the API uses today.
        var response = await _client.GetAsync($"/api/users/{userId}/usage/not-worn");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Empty(body.EnumerateArray());
    }

    [Fact]
    public async Task AnUnknownUser_GetsNotFound()
    {
        var response = await _client.GetAsync($"/api/users/999999/usage/not-worn?date={DateText(Today)}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task ADateThatIsNotToday_IsRefused()
    {
        var userId = await AddUserAsync("Robin");

        var response = await _client.GetAsync($"/api/users/{userId}/usage/not-worn?date={DateText(Today.AddDays(-5))}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // The task asks for the query to be tested with 50 items.
    [Fact]
    public async Task AWardrobeOf50Items_GivesTheRightList()
    {
        var userId = await AddUserAsync("Jordan", (user, add) =>
        {
            for (var n = 1; n <= 50; n++)
            {
                var name = $"Item {n:00}";
                if (n <= 10)
                {
                    // Never worn, added 1 to 10 days ago.
                    AddItem(user, add, name, addedDaysAgo: n);
                }
                else if (n <= 30)
                {
                    // Worn 60 days ago and again 1 to 20 days ago.
                    AddItem(user, add, name, addedDaysAgo: 90, wornDaysAgo: [60, n - 10]);
                }
                else if (n <= 45)
                {
                    // Worn 60 days ago and again 31 to 45 days ago.
                    AddItem(user, add, name, addedDaysAgo: 90, wornDaysAgo: [60, n]);
                }
                else
                {
                    // Never worn, added 46 to 50 days ago.
                    AddItem(user, add, name, addedDaysAgo: n);
                }
            }
        });

        var notWorn = await GetNotWornAsync(userId);

        // Items 31 to 45, worn longest ago first, then items 46 to 50, longest owned first.
        var expected = Enumerable.Range(31, 15).Reverse()
            .Concat(Enumerable.Range(46, 5).Reverse())
            .Select(n => $"Item {n:00}");
        Assert.Equal(expected, Names(notWorn));
        Assert.All(notWorn.Take(15), row => Assert.Equal(2, row.GetProperty("wearCount").GetInt32()));
        Assert.All(notWorn.Skip(15), row => Assert.Equal(0, row.GetProperty("wearCount").GetInt32()));
    }

    /// <summary>The request the usage report sends to show the items not worn, for today.</summary>
    private async Task<List<JsonElement>> GetNotWornAsync(int userId)
    {
        var body = await _client.GetFromJsonAsync<JsonElement>($"/api/users/{userId}/usage/not-worn?date={DateText(Today)}");
        return body.EnumerateArray().ToList();
    }

    private static List<string> Names(List<JsonElement> rows) =>
        rows.Select(r => r.GetProperty("name").GetString()!).ToList();

    private static string DateText(DateOnly date) => date.ToString("yyyy-MM-dd");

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

    /// <summary>Adds an item that was added that many days ago, and logs it as worn on each of the given days.</summary>
    private static void AddItem(User user, Action<object> add, string name, int addedDaysAgo, int[]? wornDaysAgo = null,
        ItemCategory category = ItemCategory.Top, string? colour = null, string? photoUrl = null)
    {
        var item = new ClothingItem
        {
            User = user,
            Name = name,
            Category = category,
            Colour = colour,
            PhotoUrl = photoUrl,
            CreatedAt = Today.AddDays(-addedDaysAgo).ToDateTime(new TimeOnly(12, 0), DateTimeKind.Utc),
        };
        add(item);

        foreach (var daysAgo in wornDaysAgo ?? Array.Empty<int>())
        {
            add(new WearLogEntry { User = user, ClothingItem = item, WornOn = Today.AddDays(-daysAgo) });
        }
    }
}
