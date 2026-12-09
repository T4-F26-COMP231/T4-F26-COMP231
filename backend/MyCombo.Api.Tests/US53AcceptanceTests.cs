using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US53 – As a Wardrobe Optimizer, I want to see how many times each item has been worn
// so that I know which pieces I rely on.
//
// Acceptance test (Test 1): Open the wardrobe usage list.
// Expected outcome: Each of the user's items shows its wear count and last-worn date,
// ordered from least to most worn.
public class US53AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.UtcNow);

    [Fact]
    public async Task OpenWardrobeUsage_EachItemShowsItsWearCountAndLastWornDate()
    {
        int userId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = NewUser("Riley");
            var otherUser = NewUser("Other");
            var shirt = NewItem(user, "White oxford shirt", ItemCategory.Top, "White");
            var chinos = NewItem(user, "Navy chinos", ItemCategory.Bottom, "Navy");
            var belt = NewItem(user, "Brown leather belt", ItemCategory.Accessory, "Brown");

            db.Users.AddRange(user, otherUser);
            db.ClothingItems.AddRange(shirt, chinos, belt,
                NewItem(otherUser, "Other user's hoodie", ItemCategory.Top, "Red"));
            db.WearLog.AddRange(
                new WearLogEntry { User = user, ClothingItem = shirt, WornOn = Today.AddDays(-10) },
                new WearLogEntry { User = user, ClothingItem = shirt, WornOn = Today.AddDays(-5) },
                new WearLogEntry { User = user, ClothingItem = shirt, WornOn = Today.AddDays(-1) },
                new WearLogEntry { User = user, ClothingItem = chinos, WornOn = Today.AddDays(-4) });
            await db.SaveChangesAsync();

            userId = user.Id;
        }

        var response = await _client.GetAsync($"/api/users/{userId}/usage/wear-counts");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var rows = (await response.Content.ReadFromJsonAsync<JsonElement>()).EnumerateArray().ToList();

        Assert.Equal(["Brown leather belt", "Navy chinos", "White oxford shirt"],
            rows.Select(row => row.GetProperty("name").GetString()));
        Assert.DoesNotContain(rows, row => row.GetProperty("name").GetString() == "Other user's hoodie");

        var beltRow = rows[0];
        Assert.Equal("Accessory", beltRow.GetProperty("category").GetString());
        Assert.Equal("Brown", beltRow.GetProperty("colour").GetString());
        Assert.Equal(0, beltRow.GetProperty("wearCount").GetInt32());
        Assert.Equal(JsonValueKind.Null, beltRow.GetProperty("lastWornOn").ValueKind);

        var chinosRow = rows[1];
        Assert.Equal(1, chinosRow.GetProperty("wearCount").GetInt32());
        Assert.Equal(Today.AddDays(-4).ToString("yyyy-MM-dd"),
            chinosRow.GetProperty("lastWornOn").GetString());

        var shirtRow = rows[2];
        Assert.Equal("Top", shirtRow.GetProperty("category").GetString());
        Assert.Equal("White", shirtRow.GetProperty("colour").GetString());
        Assert.Equal(3, shirtRow.GetProperty("wearCount").GetInt32());
        Assert.Equal(Today.AddDays(-1).ToString("yyyy-MM-dd"),
            shirtRow.GetProperty("lastWornOn").GetString());
    }

    private static User NewUser(string name) =>
        new() { DisplayName = name, Email = $"{name.ToLowerInvariant()}-{Guid.NewGuid():N}@example.com" };

    private static ClothingItem NewItem(User user, string name, ItemCategory category, string colour) =>
        new() { User = user, Name = name, Category = category, Colour = colour };
}
