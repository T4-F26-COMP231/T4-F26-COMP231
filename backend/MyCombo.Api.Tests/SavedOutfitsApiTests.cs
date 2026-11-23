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

    [Fact]
    public async Task SaveOutfit_WithValidNameAndItems_CreatesOutfitAndReturns201()
    {
        var userId = await AddUserAsync();
        var itemId1 = await AddItemAsync(userId, ItemCategory.Top, "White shirt");
        var itemId2 = await AddItemAsync(userId, ItemCategory.Bottom, "Blue jeans");

        var response = await _client.PostAsJsonAsync($"/api/users/{userId}/outfits", new
        {
            name = "Casual Friday",
            tag = "work",
            itemIds = new[] { itemId1, itemId2 }
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.True(created.GetProperty("id").GetInt32() > 0);
        Assert.Equal("Casual Friday", created.GetProperty("name").GetString());
        Assert.Equal("work", created.GetProperty("tag").GetString());

        var items = created.GetProperty("items").EnumerateArray().ToList();
        Assert.Equal(2, items.Count);
        Assert.Equal("Top", items[0].GetProperty("category").GetString());
        Assert.Equal("Bottom", items[1].GetProperty("category").GetString());

        // Verify it is in the list
        var all = await GetOutfitsAsync(userId);
        Assert.Single(all.EnumerateArray());
    }

    [Fact]
    public async Task SaveOutfit_WithoutItemIds_SavesTodayOutfitWithoutTrackingCollision()
    {
        var userId = await AddUserAsync();
        await AddItemAsync(userId, ItemCategory.Top, "Top 1");
        await AddItemAsync(userId, ItemCategory.Bottom, "Bottom 1");
        await AddItemAsync(userId, ItemCategory.Footwear, "Shoes 1");

        var response = await _client.PostAsJsonAsync($"/api/users/{userId}/outfits", new
        {
            name = "Auto Saved Look"
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Auto Saved Look", created.GetProperty("name").GetString());
        var items = created.GetProperty("items").EnumerateArray().ToList();
        Assert.Equal(3, items.Count);
    }

    [Fact]
    public async Task SaveOutfit_WithoutName_Returns400BadRequest()
    {
        var userId = await AddUserAsync();

        var response = await _client.PostAsJsonAsync($"/api/users/{userId}/outfits", new
        {
            name = "   ",
            tag = "work"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task SaveOutfit_WithDuplicateName_Returns400BadRequest()
    {
        var userId = await AddUserAsync();
        var itemId = await AddItemAsync(userId, ItemCategory.Top, "Blue polo");

        var first = await _client.PostAsJsonAsync($"/api/users/{userId}/outfits", new
        {
            name = "Office Wear",
            itemIds = new[] { itemId }
        });
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);

        // Attempt to save another outfit with the exact same name (case-insensitive)
        var second = await _client.PostAsJsonAsync($"/api/users/{userId}/outfits", new
        {
            name = "office wear",
            itemIds = new[] { itemId }
        });
        Assert.Equal(HttpStatusCode.BadRequest, second.StatusCode);
    }

    [Fact]
    public async Task SaveOutfit_WithForeignItems_Returns400BadRequest()
    {
        var userId = await AddUserAsync();
        var otherUserId = await AddUserAsync();
        var foreignItemId = await AddItemAsync(otherUserId, ItemCategory.Top, "Someone else's shirt");

        var response = await _client.PostAsJsonAsync($"/api/users/{userId}/outfits", new
        {
            name = "Stolen look",
            itemIds = new[] { foreignItemId }
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task SaveOutfit_UnknownUser_Returns404()
    {
        var response = await _client.PostAsJsonAsync("/api/users/999999/outfits", new
        {
            name = "No user"
        });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetSavedOutfit_ReturnsSingleOutfitById()
    {
        var userId = await AddUserAsync();
        var itemId = await AddItemAsync(userId, ItemCategory.Top, "Cool tee");

        var postResponse = await _client.PostAsJsonAsync($"/api/users/{userId}/outfits", new
        {
            name = "Summer Tee",
            itemIds = new[] { itemId }
        });
        var created = await postResponse.Content.ReadFromJsonAsync<JsonElement>();
        var outfitId = created.GetProperty("id").GetInt32();

        var getResponse = await _client.GetAsync($"/api/users/{userId}/outfits/{outfitId}");
        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
        var outfit = await getResponse.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(outfitId, outfit.GetProperty("id").GetInt32());
        Assert.Equal("Summer Tee", outfit.GetProperty("name").GetString());
    }

    private async Task<int> AddItemAsync(int userId, ItemCategory category, string name)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var item = new ClothingItem { UserId = userId, Category = category, Name = name };
        db.ClothingItems.Add(item);
        await db.SaveChangesAsync();
        return item.Id;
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
