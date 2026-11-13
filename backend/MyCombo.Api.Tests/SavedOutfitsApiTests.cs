using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US31 – TSK02: the API endpoint that lists a user's saved outfits.
public class SavedOutfitsApiTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task UserWithNoSavedOutfits_GetsEmptyList()
    {
        var userId = await AddUserAsync();

        var outfits = await GetOutfitsAsync(userId);

        Assert.Empty(outfits.EnumerateArray());
    }

    [Fact]
    public async Task UnknownUser_ReturnsNotFound()
    {
        var response = await _client.GetAsync("/api/users/999999/outfits");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task OnlyTheUsersOwnOutfitsAreListed()
    {
        var userId = await AddUserAsync();
        var otherUserId = await AddUserAsync();
        await AddOutfitAsync(userId, "Mine", DateTime.UtcNow);
        await AddOutfitAsync(otherUserId, "Someone else's", DateTime.UtcNow);

        var names = (await GetOutfitsAsync(userId)).EnumerateArray()
            .Select(o => o.GetProperty("name").GetString());

        Assert.Equal(["Mine"], names);
    }

    [Fact]
    public async Task NewestOutfitIsListedFirst()
    {
        var userId = await AddUserAsync();
        await AddOutfitAsync(userId, "Oldest", DateTime.UtcNow.AddDays(-3));
        await AddOutfitAsync(userId, "Newest", DateTime.UtcNow);
        await AddOutfitAsync(userId, "Middle", DateTime.UtcNow.AddDays(-1));

        var names = (await GetOutfitsAsync(userId)).EnumerateArray()
            .Select(o => o.GetProperty("name").GetString());

        Assert.Equal(["Newest", "Middle", "Oldest"], names);
    }

    [Fact]
    public async Task ItemsAreListedTopBottomFootwearAccessory()
    {
        var userId = await AddUserAsync();
        await AddOutfitAsync(userId, "Full outfit", DateTime.UtcNow,
            ItemCategory.Accessory, ItemCategory.Footwear, ItemCategory.Top, ItemCategory.Bottom);

        var outfit = (await GetOutfitsAsync(userId)).EnumerateArray().Single();
        var categories = outfit.GetProperty("items").EnumerateArray()
            .Select(i => i.GetProperty("category").GetString());

        Assert.Equal(["Top", "Bottom", "Footwear", "Accessory"], categories);
    }

    private async Task<JsonElement> GetOutfitsAsync(int userId)
    {
        var response = await _client.GetAsync($"/api/users/{userId}/outfits");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    private async Task<int> AddUserAsync()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User { DisplayName = "Outfit Tester", Email = $"outfits-{Guid.NewGuid():N}@example.com" };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user.Id;
    }

    private async Task AddOutfitAsync(int userId, string name, DateTime createdAt, params ItemCategory[] categories)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.Outfits.Add(new Outfit
        {
            UserId = userId,
            Name = name,
            CreatedAt = createdAt,
            Items = categories
                .Select(c => new OutfitItem { ClothingItem = new ClothingItem { UserId = userId, Category = c, Name = $"{c} item" } })
                .ToList(),
        });
        await db.SaveChangesAsync();
    }
}
