using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US13 – As a Regular User, I want to tag an item's colour so that outfits combine colours that go together.
//
// Acceptance test (Test 1): Tag a shirt as "Navy" and save.
// Expected outcome: The item shows the Navy colour tag.
//
// The add-item screen saves with POST /api/wardrobe.
public class US13AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    // The fixed colour list, in the order the app shows it. Kept separately from
    // ItemColours.All so that changing the list by accident fails a test.
    private static readonly string[] FixedColours =
    [
        "White", "Black", "Grey", "Charcoal", "Navy", "Blue", "Light Blue", "Beige", "Tan", "Brown",
        "Olive", "Green", "Burgundy", "Red", "Pink", "Purple", "Yellow", "Orange", "Multicolour",
    ];

    [Fact]
    public async Task TagAShirtAsNavyAndSave_TheItemIsStoredWithTheNavyColourTag()
    {
        var userId = await AddUserAsync("Riley");

        // Tag a shirt as "Navy" and save, as the add-item screen does.
        var response = await SaveItemAsync(
            new { userId, category = "Top", colour = "Navy", pattern = "Solid", fit = "Regular", formality = "Casual" });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var saved = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Navy", saved.GetProperty("colour").GetString());

        // The item in the user's wardrobe carries the Navy colour tag.
        var item = Assert.Single(await ItemsOfAsync(userId));
        Assert.Equal(saved.GetProperty("id").GetInt32(), item.Id);
        Assert.Equal("Navy", item.Colour);
        Assert.Equal(ItemCategory.Top, item.Category);
    }

    [Fact]
    public async Task EveryColourInTheFixedList_CanBeSaved()
    {
        var userId = await AddUserAsync("Sam");

        foreach (var colour in FixedColours)
        {
            var response = await SaveItemAsync(new { userId, category = "Top", colour, formality = "Casual" });

            Assert.True(response.StatusCode == HttpStatusCode.Created,
                $"\"{colour}\" was refused (HTTP {(int)response.StatusCode}).");
        }

        // Each item is stored with its own colour.
        var stored = (await ItemsOfAsync(userId)).OrderBy(i => i.Id).Select(i => i.Colour);
        Assert.Equal(FixedColours, stored);
    }

    [Theory]
    [InlineData("Turquoise")] // not in the list
    [InlineData("")]          // empty
    public async Task ColourOutsideTheFixedList_IsRefusedAndNothingIsSaved(string colour)
    {
        var userId = await AddUserAsync("Jamie");

        var response = await SaveItemAsync(new { userId, category = "Top", colour, formality = "Casual" });

        await AssertInvalidColourAsync(response);
        Assert.Empty(await ItemsOfAsync(userId));
    }

    [Fact]
    public async Task SaveWithoutAColour_IsRefusedAndNothingIsSaved()
    {
        var userId = await AddUserAsync("Alexis");

        var response = await SaveItemAsync(new { userId, category = "Top", pattern = "Solid", fit = "Regular", formality = "Casual" });

        await AssertInvalidColourAsync(response);
        Assert.Empty(await ItemsOfAsync(userId));
    }

    [Fact]
    public void TheApiColourList_MatchesTheApp()
    {
        Assert.Equal(FixedColours, ItemColours.All);
    }

    /// <summary>The request the add-item screen sends when "Save item" is pressed.</summary>
    private Task<HttpResponseMessage> SaveItemAsync(object item) =>
        _client.PostAsJsonAsync("/api/wardrobe", item);

    private static async Task AssertInvalidColourAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Invalid colour", body.GetProperty("message").GetString());
    }

    private async Task<int> AddUserAsync(string name)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User { DisplayName = name, Email = $"{name.ToLowerInvariant()}-{Guid.NewGuid():N}@example.com" };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user.Id;
    }

    private async Task<List<ClothingItem>> ItemsOfAsync(int userId)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return await db.ClothingItems.AsNoTracking().Where(i => i.UserId == userId).ToListAsync();
    }
}
