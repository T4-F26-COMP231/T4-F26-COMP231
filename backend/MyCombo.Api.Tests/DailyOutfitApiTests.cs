using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;
using MyCombo.Api.Recommendations;

namespace MyCombo.Api.Tests;

// US02 – TSK03: the daily-outfit endpoint, cached for the day.
public class DailyOutfitApiTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.UtcNow);

    [Fact]
    public async Task DailyOutfit_HasATopBottomFootwearAndAccessoryFromTheUsersWardrobe()
    {
        var userId = await AddUserAsync((u, add) =>
        {
            add(NewItem(u, "Shirt", ItemCategory.Top));
            add(NewItem(u, "Jeans", ItemCategory.Bottom));
            add(NewItem(u, "Boots", ItemCategory.Footwear));
            add(NewItem(u, "Belt", ItemCategory.Accessory));
        });

        var outfit = await GetOutfitAsync(userId);

        Assert.Equal(Today.ToString("yyyy-MM-dd"), outfit.GetProperty("date").GetString());
        Assert.Equal(["Shirt", "Jeans", "Boots", "Belt"], Names(outfit));
        Assert.Equal(["Top", "Bottom", "Footwear", "Accessory"], Categories(outfit));
        Assert.Empty(outfit.GetProperty("missingCategories").EnumerateArray());
    }

    [Fact]
    public async Task DailyOutfit_WithoutAnAccessory_IsStillComplete()
    {
        var userId = await AddUserAsync((u, add) =>
        {
            add(NewItem(u, "Shirt", ItemCategory.Top));
            add(NewItem(u, "Jeans", ItemCategory.Bottom));
            add(NewItem(u, "Boots", ItemCategory.Footwear));
        });

        var outfit = await GetOutfitAsync(userId);

        Assert.Equal(["Shirt", "Jeans", "Boots"], Names(outfit));
    }

    [Fact]
    public async Task DailyOutfit_IsTheSameAllDay_EvenAfterNewItemsAreAdded()
    {
        var userId = await AddUserAsync((u, add) =>
        {
            add(NewItem(u, "Shirt", ItemCategory.Top));
            add(NewItem(u, "Jeans", ItemCategory.Bottom));
            add(NewItem(u, "Boots", ItemCategory.Footwear));
        });
        var first = Names(await GetOutfitAsync(userId));

        // A new top would be eligible, but today's outfit comes from the cache.
        await AddItemsAsync(userId, NewItem(null, "New top", ItemCategory.Top));
        var second = Names(await GetOutfitAsync(userId));

        Assert.Equal(first, second);
        var cached = await CacheGetAsync(userId, Today);
        Assert.NotNull(cached);
        Assert.Equal(3, cached.Count);
    }

    [Fact]
    public async Task DailyOutfit_IsPickedAgain_WhenACachedItemIsDeleted()
    {
        var userId = await AddUserAsync((u, add) =>
        {
            add(NewItem(u, "Shirt", ItemCategory.Top));
            add(NewItem(u, "Tee", ItemCategory.Top));
            add(NewItem(u, "Jeans", ItemCategory.Bottom));
            add(NewItem(u, "Boots", ItemCategory.Footwear));
        });
        var first = await GetOutfitAsync(userId);
        var topId = first.GetProperty("items")[0].GetProperty("id").GetInt32();
        var topName = Names(first)[0];

        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.ClothingItems.Remove(db.ClothingItems.Single(i => i.Id == topId));
            await db.SaveChangesAsync();
        }
        var second = Names(await GetOutfitAsync(userId));

        Assert.Equal(topName == "Shirt" ? "Tee" : "Shirt", second[0]);
        Assert.Equal(["Jeans", "Boots"], second.Skip(1));
    }

    [Fact]
    public async Task DailyOutfit_WithAMissingCategory_ListsItAndIsNotCached()
    {
        var userId = await AddUserAsync((u, add) =>
        {
            add(NewItem(u, "Shirt", ItemCategory.Top));
            add(NewItem(u, "Jeans", ItemCategory.Bottom));
        });

        var outfit = await GetOutfitAsync(userId);

        Assert.Empty(outfit.GetProperty("items").EnumerateArray());
        Assert.Equal(["Footwear"], outfit.GetProperty("missingCategories").EnumerateArray().Select(c => c.GetString()));
        Assert.Null(await CacheGetAsync(userId, Today));

        // Once footwear is added the outfit appears straight away.
        await AddItemsAsync(userId, NewItem(null, "Boots", ItemCategory.Footwear));
        Assert.Equal(["Shirt", "Jeans", "Boots"], Names(await GetOutfitAsync(userId)));
    }

    [Fact]
    public async Task DailyOutfit_PrefersTheUsersPreferredStyles()
    {
        var userId = await AddUserAsync((u, add) =>
        {
            add(NewItem(u, "Classic shirt", ItemCategory.Top, ItemStyle.Classic));
            add(NewItem(u, "Minimal tee", ItemCategory.Top, ItemStyle.Minimal));
            add(NewItem(u, "Classic trousers", ItemCategory.Bottom, ItemStyle.Classic));
            add(NewItem(u, "Minimal jeans", ItemCategory.Bottom, ItemStyle.Minimal));
            // No minimal footwear, so any footwear is used rather than leaving it out.
            add(NewItem(u, "Classic loafers", ItemCategory.Footwear, ItemStyle.Classic));
            u.PreferredStyles.Add(new UserPreferredStyle { Style = ItemStyle.Minimal });
        });

        var outfit = await GetOutfitAsync(userId);

        Assert.Equal(["Minimal tee", "Minimal jeans", "Classic loafers"], Names(outfit));
    }

    [Fact]
    public async Task DailyOutfit_PrefersItemsWornLeastRecently()
    {
        var userId = await AddUserAsync((u, add) =>
        {
            var wornYesterday = NewItem(u, "Worn yesterday", ItemCategory.Top);
            var wornLastMonth = NewItem(u, "Worn last month", ItemCategory.Top);
            add(wornYesterday);
            add(wornLastMonth);
            add(NewItem(u, "Jeans", ItemCategory.Bottom));
            add(NewItem(u, "Boots", ItemCategory.Footwear));
            add(new WearLogEntry { User = u, ClothingItem = wornYesterday, WornOn = Today.AddDays(-1) });
            add(new WearLogEntry { User = u, ClothingItem = wornLastMonth, WornOn = Today.AddDays(-30) });
        });

        var outfit = await GetOutfitAsync(userId);

        Assert.Equal("Worn last month", Names(outfit)[0]);
    }

    [Fact]
    public async Task DailyOutfit_ForUnknownUser_Returns404()
    {
        var response = await _client.GetAsync("/api/users/999999/dashboard/daily-outfit");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task DailyOutfit_ForADateThatIsNotToday_Returns400()
    {
        var response = await _client.GetAsync($"/api/users/1/dashboard/daily-outfit?date={Today.AddDays(5):yyyy-MM-dd}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private async Task<JsonElement> GetOutfitAsync(int userId)
    {
        var response = await _client.GetAsync($"/api/users/{userId}/dashboard/daily-outfit?date={Today:yyyy-MM-dd}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    private async Task<int> AddUserAsync(Action<User, Action<object>> build)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User { DisplayName = "Daily", Email = $"daily-{Guid.NewGuid():N}@example.com" };
        db.Users.Add(user);
        build(user, entity => db.Add(entity));
        await db.SaveChangesAsync();
        return user.Id;
    }

    private async Task AddItemsAsync(int userId, params ClothingItem[] items)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        foreach (var item in items)
        {
            item.UserId = userId;
        }
        db.ClothingItems.AddRange(items);
        await db.SaveChangesAsync();
    }

    private async Task<IReadOnlyList<int>?> CacheGetAsync(int userId, DateOnly date) =>
        await factory.Services.GetRequiredService<DailyOutfitCache>().GetAsync(userId, date);

    private static List<string> Names(JsonElement outfit) =>
        outfit.GetProperty("items").EnumerateArray().Select(i => i.GetProperty("name").GetString()!).ToList();

    private static List<string> Categories(JsonElement outfit) =>
        outfit.GetProperty("items").EnumerateArray().Select(i => i.GetProperty("category").GetString()!).ToList();

    private static ClothingItem NewItem(User? user, string name, ItemCategory category, ItemStyle? style = null) =>
        new() { User = user, Name = name, Category = category, Style = style };
}
