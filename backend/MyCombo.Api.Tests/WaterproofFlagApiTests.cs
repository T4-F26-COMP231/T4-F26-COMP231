using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US36 – As a Regular User, I want waterproof outerwear suggested when rain or snow is forecast so that I stay dry.
//
// Acceptance test (Test 1): Generate an outfit when rain is forecast.
// Expected outcome: The outfit includes a jacket tagged waterproof.
//
// These tests cover the tag. The add-item screen saves it with POST /api/wardrobe and the wardrobe list reads it with GET /api/wardrobe.
public class WaterproofFlagApiTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task SaveAJacketTickedAsWaterproof_TheItemIsStoredAndReadBackAsWaterproof()
    {
        var userId = await AddUserAsync("Riley");

        // Tick Waterproof on a jacket and save, as the add-item screen does.
        var response = await SaveItemAsync(
            new { userId, name = "Navy rain jacket", category = "Top", colour = "Navy", pattern = "Solid", fit = "Regular", formality = "Casual", isWaterproof = true });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var saved = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(saved.GetProperty("isWaterproof").GetBoolean());

        // The stored item is waterproof.
        var item = Assert.Single(await ItemsOfAsync(userId));
        Assert.True(item.IsWaterproof);

        // The wardrobe list returns it as waterproof.
        var listed = await _client.GetFromJsonAsync<JsonElement>($"/api/wardrobe?userId={userId}");
        var listedItem = Assert.Single(listed.EnumerateArray());
        Assert.Equal("Navy rain jacket", listedItem.GetProperty("name").GetString());
        Assert.True(listedItem.GetProperty("isWaterproof").GetBoolean());

        // Reading the one item returns it as waterproof too.
        var one = await _client.GetFromJsonAsync<JsonElement>($"/api/wardrobe/{item.Id}");
        Assert.True(one.GetProperty("isWaterproof").GetBoolean());
    }

    [Fact]
    public async Task SaveAnItemWithTheTickBoxOff_TheItemIsNotWaterproof()
    {
        var userId = await AddUserAsync("Sam");

        var response = await SaveItemAsync(new { userId, category = "Top", colour = "White", formality = "Casual", isWaterproof = false });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var item = Assert.Single(await ItemsOfAsync(userId));
        Assert.False(item.IsWaterproof);

        var listed = await _client.GetFromJsonAsync<JsonElement>($"/api/wardrobe?userId={userId}");
        var listedItem = Assert.Single(listed.EnumerateArray());
        Assert.False(listedItem.GetProperty("isWaterproof").GetBoolean());
    }

    [Fact]
    public async Task SaveAnItemWithoutTheFlag_TheItemIsNotWaterproof()
    {
        var userId = await AddUserAsync("Jamie");

        var response = await SaveItemAsync(new { userId, category = "Top", colour = "White", formality = "Casual" });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var item = Assert.Single(await ItemsOfAsync(userId));
        Assert.False(item.IsWaterproof);
    }

    [Fact]
    public async Task AValueThatIsNotTrueOrFalse_IsRefusedAndNothingIsSaved()
    {
        var userId = await AddUserAsync("Alexis");

        var response = await SaveItemAsync(new { userId, category = "Top", colour = "White", formality = "Casual", isWaterproof = "yes" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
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
