using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US43 – As a Regular User, I want to mark today's outfit as worn so that my clothing usage stays up to date.
// TSK03 – Tests
// Acceptance test (Test 1): Select "Mark as worn" for today's outfit.
// Expected outcome: Every item in the outfit has its wear count updated and its last-worn date set to today.
public class US43AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.UtcNow);

    [Fact]
    public async Task MarkTodaysOutfitAsWorn_UpdatesUsageForEveryOutfitItem()
    {
        int userId;
        int extraTopId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = NewUser("Morgan Reed");
            var shirt = NewItem(user, "White oxford shirt", ItemCategory.Top);
            var extraTop = NewItem(user, "Grey crew-neck tee", ItemCategory.Top);
            db.Users.Add(user);
            db.ClothingItems.AddRange(
                shirt,
                extraTop,
                NewItem(user, "Navy chinos", ItemCategory.Bottom),
                NewItem(user, "Brown loafers", ItemCategory.Footwear),
                NewItem(user, "Leather belt", ItemCategory.Accessory));
            await db.SaveChangesAsync();

            userId = user.Id;
            extraTopId = extraTop.Id;
        }

        // The dashboard supplies today's outfit; the Mark as worn action records each of its items.
        var outfitResponse = await _client.GetAsync(
            $"/api/users/{userId}/dashboard/daily-outfit?date={Today:yyyy-MM-dd}");
        Assert.Equal(HttpStatusCode.OK, outfitResponse.StatusCode);
        var outfit = await outfitResponse.Content.ReadFromJsonAsync<JsonElement>();
        var outfitItemIds = outfit.GetProperty("items").EnumerateArray()
            .Select(item => item.GetProperty("id").GetInt32())
            .ToList();
        Assert.Equal(4, outfitItemIds.Count);
        Assert.DoesNotContain(extraTopId, outfitItemIds);

        foreach (var itemId in outfitItemIds)
        {
            var markResponse = await _client.PostAsync(
                $"/api/users/{userId}/usage/mark-worn/{itemId}?wornOn={Today:yyyy-MM-dd}", null);
            Assert.Equal(HttpStatusCode.OK, markResponse.StatusCode);

            var result = await markResponse.Content.ReadFromJsonAsync<JsonElement>();
            Assert.Equal(itemId, result.GetProperty("itemId").GetInt32());
            Assert.Equal(Today.ToString("yyyy-MM-dd"), result.GetProperty("wornOn").GetString());
        }

        var countsResponse = await _client.GetAsync($"/api/users/{userId}/usage/wear-counts");
        Assert.Equal(HttpStatusCode.OK, countsResponse.StatusCode);
        var counts = await countsResponse.Content.ReadFromJsonAsync<JsonElement>();
        var countById = counts.EnumerateArray()
            .ToDictionary(item => item.GetProperty("itemId").GetInt32());

        foreach (var itemId in outfitItemIds)
        {
            Assert.Equal(1, countById[itemId].GetProperty("wearCount").GetInt32());
            Assert.Equal(Today.ToString("yyyy-MM-dd"),
                countById[itemId].GetProperty("lastWornOn").GetString());
        }

        Assert.Equal(0, countById[extraTopId].GetProperty("wearCount").GetInt32());
        Assert.Equal(JsonValueKind.Null, countById[extraTopId].GetProperty("lastWornOn").ValueKind);
    }

    private static User NewUser(string name) =>
        new() { DisplayName = name, Email = $"{name.ToLowerInvariant().Replace(" ", "")}-{Guid.NewGuid():N}@example.com" };

    private static ClothingItem NewItem(User user, string name, ItemCategory category) =>
        new() { User = user, Name = name, Category = category };
}
