using System.Net;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US58 – TSK03: delete a saved outfit (DELETE /api/users/{userId}/outfits/{outfitId}).
public class SavedOutfitDeleteApiTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task Delete_RemovesTheOutfitFromTheSavedList()
    {
        var userId = await AddUserAsync();
        var (outfitId, _) = await AddOutfitAsync(userId, "Weekend errands");
        var (keptId, _) = await AddOutfitAsync(userId, "Monday office");

        var response = await _client.DeleteAsync($"/api/users/{userId}/outfits/{outfitId}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal([keptId], await db.Outfits.Where(o => o.UserId == userId).Select(o => o.Id).ToListAsync());
        Assert.False(await db.OutfitItems.AnyAsync(oi => oi.OutfitId == outfitId));
    }

    [Fact]
    public async Task Delete_KeepsTheOutfitsItemsInTheWardrobe()
    {
        var userId = await AddUserAsync();
        var (outfitId, itemIds) = await AddOutfitAsync(userId, "Weekend errands");

        await _client.DeleteAsync($"/api/users/{userId}/outfits/{outfitId}");

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var wardrobe = await db.ClothingItems.Where(i => i.UserId == userId).Select(i => i.Id).ToListAsync();
        Assert.Equal(itemIds.Order(), wardrobe.Order());
    }

    [Fact]
    public async Task Delete_KeepsTheWearHistory_WithoutTheOutfit()
    {
        var userId = await AddUserAsync();
        var (outfitId, itemIds) = await AddOutfitAsync(userId, "Weekend errands");
        int entryId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var logged = new WearLogEntry { UserId = userId, ClothingItemId = itemIds[0], OutfitId = outfitId, WornOn = new DateOnly(2026, 11, 30) };
            db.WearLog.Add(logged);
            await db.SaveChangesAsync();
            entryId = logged.Id;
        }

        var response = await _client.DeleteAsync($"/api/users/{userId}/outfits/{outfitId}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var entry = await db.WearLog.AsNoTracking().SingleAsync(w => w.Id == entryId);
            Assert.Null(entry.OutfitId);
            Assert.Equal(itemIds[0], entry.ClothingItemId);
        }
    }

    [Fact]
    public async Task Delete_AnotherUsersOutfit_Returns404AndKeepsIt()
    {
        var userId = await AddUserAsync();
        var otherUserId = await AddUserAsync();
        var (outfitId, _) = await AddOutfitAsync(userId, "Mine");

        var response = await _client.DeleteAsync($"/api/users/{otherUserId}/outfits/{outfitId}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.True(await db.Outfits.AnyAsync(o => o.Id == outfitId));
    }

    [Fact]
    public async Task Delete_AnUnknownOutfit_Returns404()
    {
        var userId = await AddUserAsync();

        var response = await _client.DeleteAsync($"/api/users/{userId}/outfits/999999");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Delete_ThenTheListNoLongerShowsIt()
    {
        var userId = await AddUserAsync();
        var (outfitId, _) = await AddOutfitAsync(userId, "Weekend errands");

        await _client.DeleteAsync($"/api/users/{userId}/outfits/{outfitId}");

        var list = await _client.GetStringAsync($"/api/users/{userId}/outfits");
        Assert.Equal("[]", list);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"/api/users/{userId}/outfits/{outfitId}")).StatusCode);
    }


    private async Task<int> AddUserAsync()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User { DisplayName = "Outfit Tester", Email = $"delete-outfit-{Guid.NewGuid():N}@example.com" };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user.Id;
    }

    private async Task<(int OutfitId, List<int> ItemIds)> AddOutfitAsync(int userId, string name)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var items = new[] { ItemCategory.Top, ItemCategory.Bottom, ItemCategory.Footwear }
            .Select(c => new ClothingItem { UserId = userId, Category = c, Name = $"{c} item" })
            .ToList();
        var outfit = new Outfit
        {
            UserId = userId,
            Name = name,
            Items = items.Select(i => new OutfitItem { ClothingItem = i }).ToList(),
        };
        db.Outfits.Add(outfit);
        await db.SaveChangesAsync();
        return (outfit.Id, items.Select(i => i.Id).ToList());
    }
}
