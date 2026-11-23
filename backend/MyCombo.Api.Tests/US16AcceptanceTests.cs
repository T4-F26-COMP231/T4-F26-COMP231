using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US16 – As a Regular User, I want to tag an item's formality (casual, business casual, or formal) so that outfits suit the occasion.
//
// Acceptance test (Test 1): Tag a blazer as "Formal" and save.
// Expected outcome: The item shows the Formal tag.
//
// The add-item screen saves with POST /api/wardrobe and the wardrobe list reads with GET /api/wardrobe.
public class US16AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task TagABlazerAsFormalAndSave_TheItemShowsTheFormalTag()
    {
        var userId = await AddUserAsync("Riley");

        // Tag a blazer as "Formal" and save, as the add-item screen does.
        var response = await SaveItemAsync(
            new { userId, name = "Black blazer", category = "Top", colour = "Black", pattern = "Solid", fit = "Slim", formality = "Formal" });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var saved = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Formal", saved.GetProperty("formality").GetString());

        // The stored item carries the Formal tag.
        var item = Assert.Single(await ItemsOfAsync(userId));
        Assert.Equal(saved.GetProperty("id").GetInt32(), item.Id);
        Assert.Equal(ItemFormality.Formal, item.Formality);

        // The wardrobe list shows the item with the Formal tag.
        var listed = await _client.GetFromJsonAsync<JsonElement>($"/api/wardrobe?userId={userId}");
        var listedItem = Assert.Single(listed.EnumerateArray());
        Assert.Equal("Black blazer", listedItem.GetProperty("name").GetString());
        Assert.Equal("Formal", listedItem.GetProperty("formality").GetString());
    }

    [Theory]
    [InlineData("Casual", ItemFormality.Casual)]
    [InlineData("BusinessCasual", ItemFormality.BusinessCasual)]
    [InlineData("Formal", ItemFormality.Formal)]
    public async Task EachFormality_CanBeSaved(string formality, ItemFormality expected)
    {
        var userId = await AddUserAsync("Sam");

        var response = await SaveItemAsync(new { userId, category = "Top", colour = "White", formality });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var item = Assert.Single(await ItemsOfAsync(userId));
        Assert.Equal(expected, item.Formality);
    }

    [Theory]
    [InlineData("Smart")]           // not a formality
    [InlineData("Business casual")] // the label the app shows, not the value the API stores
    [InlineData(7)]                 // a number outside the list
    public async Task FormalityOutsideTheList_IsRefusedAndNothingIsSaved(object formality)
    {
        var userId = await AddUserAsync("Jamie");

        var response = await SaveItemAsync(new { userId, category = "Top", colour = "White", formality });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(await ItemsOfAsync(userId));
    }

    [Fact]
    public async Task SaveWithoutAFormality_IsRefusedAndNothingIsSaved()
    {
        var userId = await AddUserAsync("Alexis");

        var response = await SaveItemAsync(new { userId, category = "Top", colour = "White", pattern = "Solid", fit = "Regular" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Invalid formality", body.GetProperty("message").GetString());
        Assert.Empty(await ItemsOfAsync(userId));
    }

    /// <summary>The request the add-item screen sends when "Save item" is pressed.</summary>
    private Task<HttpResponseMessage> SaveItemAsync(object item) =>
        _client.PostAsJsonAsync("/api/wardrobe", item);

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
