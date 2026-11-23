using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US18 – TSK02: Delete the Item and its photo through the API.
public class WardrobeItemDeleteApiTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task DeleteItem_WhenExists_RemovesFromDatabaseAndReturnsOk()
    {
        var userId = await AddUserAsync();
        var item = await AddClothingItemAsync(userId, "Navy Chinos", ItemCategory.Bottom);

        var response = await _client.DeleteAsync($"/api/wardrobe/{item.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var deleted = await db.ClothingItems.FindAsync(item.Id);
        Assert.Null(deleted);
    }

    [Fact]
    public async Task DeleteItem_WithPhotoUrl_DeletesPhotoAndReturnsOk()
    {
        var userId = await AddUserAsync();
        var item = await AddClothingItemAsync(
            userId,
            "White Oxford Shirt",
            ItemCategory.Top,
            photoUrl: "https://mycombostorage.blob.core.windows.net/clothing-items/shirt-abc.jpg");

        var response = await _client.DeleteAsync($"/api/wardrobe/{item.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var deleted = await db.ClothingItems.FindAsync(item.Id);
        Assert.Null(deleted);
    }

    [Fact]
    public async Task DeleteItem_WhenNotFound_ReturnsNotFound()
    {
        var response = await _client.DeleteAsync("/api/wardrobe/999999");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task DeleteItem_WithUserScopedRoute_RemovesItem()
    {
        var userId = await AddUserAsync();
        var item = await AddClothingItemAsync(userId, "Brown Loafers", ItemCategory.Footwear);

        var response = await _client.DeleteAsync($"/api/users/{userId}/wardrobe/{item.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var deleted = await db.ClothingItems.FindAsync(item.Id);
        Assert.Null(deleted);
    }

    [Fact]
    public async Task DeleteItem_WhenPartOfSavedOutfit_RemovesItemFromOutfitItems()
    {
        var userId = await AddUserAsync();
        var item = await AddClothingItemAsync(userId, "Leather Belt", ItemCategory.Accessory);

        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var outfit = new Outfit
            {
                UserId = userId,
                Name = "Work Outfit",
                CreatedAt = DateTime.UtcNow,
                Items = [new OutfitItem { ClothingItemId = item.Id }]
            };
            db.Outfits.Add(outfit);
            await db.SaveChangesAsync();
        }

        var response = await _client.DeleteAsync($"/api/wardrobe/{item.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            Assert.Null(await db.ClothingItems.FindAsync(item.Id));
            Assert.DoesNotContain(db.OutfitItems, oi => oi.ClothingItemId == item.Id);
        }
    }

    [Fact]
    public async Task DeleteItem_WhenPartOfWearLog_RemovesItemFromWearLog()
    {
        var userId = await AddUserAsync();
        var item = await AddClothingItemAsync(userId, "Grey Tee", ItemCategory.Top);

        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.WearLog.Add(new WearLogEntry
            {
                UserId = userId,
                ClothingItemId = item.Id,
                WornOn = DateOnly.FromDateTime(DateTime.UtcNow)
            });
            await db.SaveChangesAsync();
        }

        var response = await _client.DeleteAsync($"/api/wardrobe/{item.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            Assert.Null(await db.ClothingItems.FindAsync(item.Id));
            Assert.DoesNotContain(db.WearLog, w => w.ClothingItemId == item.Id);
        }
    }

    private async Task<int> AddUserAsync()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User { DisplayName = "Wardrobe User", Email = $"user-{Guid.NewGuid():N}@example.com" };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user.Id;
    }

    private async Task<ClothingItem> AddClothingItemAsync(int userId, string name, ItemCategory category, string? photoUrl = null)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var item = new ClothingItem
        {
            UserId = userId,
            Name = name,
            Category = category,
            PhotoUrl = photoUrl,
            CreatedAt = DateTime.UtcNow
        };
        db.ClothingItems.Add(item);
        await db.SaveChangesAsync();
        return item;
    }
}
