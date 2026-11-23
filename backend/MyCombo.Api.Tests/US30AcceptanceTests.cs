using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US30 – As a Regular User, I want to save a generated outfit under a name I choose so that I can wear the same combination again.
//
// Acceptance scenarios:
// 1. Save an outfit under a chosen name with selected items and optional tag.
// 2. Save a combination where items were excluded (e.g. 3-piece combination without accessory).
// 3. Save today's generated daily outfit automatically when item IDs are omitted.
// 4. Require an outfit name (reject missing or whitespace name).
// 5. Disallow duplicate outfit names for the same user.
// 6. Reject items belonging to another user's wardrobe.
// 7. Return 404 for unknown user accounts.
public class US30AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    [Fact]
    public async Task SaveNamedOutfit_WithChosenNameAndItems_CreatesOutfitAndListsUnderSavedOutfits()
    {
        // 1. Given a user with clothing items in their wardrobe
        var user = await AddUserAsync("Alex");
        var shirt = await AddItemAsync(user.Id, "White oxford shirt", ItemCategory.Top);
        var chinos = await AddItemAsync(user.Id, "Navy chinos", ItemCategory.Bottom);
        var loafers = await AddItemAsync(user.Id, "Brown loafers", ItemCategory.Footwear);
        var watch = await AddItemAsync(user.Id, "Silver watch", ItemCategory.Accessory);

        // 2. When the user saves the outfit with a chosen name, tag, and selected items
        var request = new
        {
            name = "Monday office",
            tag = "work",
            itemIds = new[] { shirt.Id, chinos.Id, loafers.Id, watch.Id }
        };

        var postResponse = await _client.PostAsJsonAsync($"/api/users/{user.Id}/outfits", request);

        // 3. Then the outfit is created with 201 Created and the correct location header
        Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);
        Assert.NotNull(postResponse.Headers.Location);

        var created = await postResponse.Content.ReadFromJsonAsync<SavedOutfitDto>(JsonOptions);
        Assert.NotNull(created);
        Assert.True(created.Id > 0);
        Assert.Equal("Monday office", created.Name);
        Assert.Equal("work", created.Tag);
        Assert.Equal(4, created.Items.Count);

        // Verify items appear in correct category order (Top, Bottom, Footwear, Accessory)
        Assert.Equal(["Top", "Bottom", "Footwear", "Accessory"],
            created.Items.Select(i => i.Category.ToString()));
        Assert.Equal(["White oxford shirt", "Navy chinos", "Brown loafers", "Silver watch"],
            created.Items.Select(i => i.Name));

        // 4. And the outfit is retrievable individually via GET /api/users/{userId}/outfits/{outfitId}
        var getOneResponse = await _client.GetAsync(postResponse.Headers.Location);
        Assert.Equal(HttpStatusCode.OK, getOneResponse.StatusCode);
        var retrieved = await getOneResponse.Content.ReadFromJsonAsync<SavedOutfitDto>(JsonOptions);
        Assert.NotNull(retrieved);
        Assert.Equal(created.Id, retrieved.Id);
        Assert.Equal("Monday office", retrieved.Name);
        Assert.Equal("work", retrieved.Tag);

        // 5. And it appears in the user's saved outfits list (so they can wear it again)
        var listResponse = await _client.GetAsync($"/api/users/{user.Id}/outfits");
        Assert.Equal(HttpStatusCode.OK, listResponse.StatusCode);
        var listed = await listResponse.Content.ReadFromJsonAsync<List<SavedOutfitDto>>(JsonOptions);
        Assert.NotNull(listed);
        var matching = Assert.Single(listed, o => o.Id == created.Id);
        Assert.Equal("Monday office", matching.Name);
        Assert.Equal("work", matching.Tag);
        Assert.Equal(4, matching.Items.Count);
    }

    [Fact]
    public async Task SaveNamedOutfit_UncheckingAccessory_SavesThreePieceCombination()
    {
        // 1. Given a user with a full outfit recommendation (including accessory)
        var user = await AddUserAsync("Jordan");
        var tee = await AddItemAsync(user.Id, "Grey tee", ItemCategory.Top);
        var jeans = await AddItemAsync(user.Id, "Dark jeans", ItemCategory.Bottom);
        var sneakers = await AddItemAsync(user.Id, "White sneakers", ItemCategory.Footwear);
        var belt = await AddItemAsync(user.Id, "Leather belt", ItemCategory.Accessory);

        // 2. When the user excludes the accessory and saves with name and no tag
        var request = new
        {
            name = "Weekend Casual",
            tag = (string?)null,
            itemIds = new[] { tee.Id, jeans.Id, sneakers.Id }
        };

        var response = await _client.PostAsJsonAsync($"/api/users/{user.Id}/outfits", request);

        // 3. Then only the 3 selected items are saved
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<SavedOutfitDto>(JsonOptions);
        Assert.NotNull(created);
        Assert.Equal("Weekend Casual", created.Name);
        Assert.Null(created.Tag);
        Assert.Equal(3, created.Items.Count);
        Assert.Equal(["Grey tee", "Dark jeans", "White sneakers"], created.Items.Select(i => i.Name));
        Assert.DoesNotContain(created.Items, i => i.Id == belt.Id);

        // 4. And the saved outfit in the grid has exactly 3 entries
        var listed = await _client.GetFromJsonAsync<List<SavedOutfitDto>>($"/api/users/{user.Id}/outfits", JsonOptions);
        Assert.NotNull(listed);
        var saved = Assert.Single(listed, o => o.Name == "Weekend Casual");
        Assert.Equal(3, saved.Items.Count);
    }

    [Fact]
    public async Task SaveNamedOutfit_OmittingItemIds_AutomaticallySavesTodayGeneratedOutfit()
    {
        // 1. Given a user with wardrobe items
        var user = await AddUserAsync("Taylor");
        await AddItemAsync(user.Id, "Polo Shirt", ItemCategory.Top);
        await AddItemAsync(user.Id, "Khaki Shorts", ItemCategory.Bottom);
        await AddItemAsync(user.Id, "Boat Shoes", ItemCategory.Footwear);

        // Generate and cache today's daily outfit
        var dailyOutfitRes = await _client.GetAsync($"/api/users/{user.Id}/dashboard/daily-outfit");
        Assert.Equal(HttpStatusCode.OK, dailyOutfitRes.StatusCode);
        var dailyOutfit = await dailyOutfitRes.Content.ReadFromJsonAsync<DailyOutfitDto>(JsonOptions);
        Assert.NotNull(dailyOutfit);
        Assert.True(dailyOutfit.Items.Count >= 3);

        // 2. When saving without specifying itemIds
        var saveRequest = new
        {
            name = "Today's Look",
            tag = "daily"
        };
        var response = await _client.PostAsJsonAsync($"/api/users/{user.Id}/outfits", saveRequest);

        // 3. Then today's outfit is saved automatically
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<SavedOutfitDto>(JsonOptions);
        Assert.NotNull(created);
        Assert.Equal("Today's Look", created.Name);
        Assert.Equal("daily", created.Tag);
        Assert.Equal(dailyOutfit.Items.Select(i => i.Id).Order(), created.Items.Select(i => i.Id).Order());
    }

    [Fact]
    public async Task SaveNamedOutfit_WithoutRequiredName_Returns400BadRequest()
    {
        var user = await AddUserAsync("Sam");
        var shirt = await AddItemAsync(user.Id, "Shirt", ItemCategory.Top);

        // Blank name
        var emptyNameResponse = await _client.PostAsJsonAsync($"/api/users/{user.Id}/outfits", new
        {
            name = "",
            itemIds = new[] { shirt.Id }
        });
        Assert.Equal(HttpStatusCode.BadRequest, emptyNameResponse.StatusCode);

        // Whitespace-only name
        var whitespaceResponse = await _client.PostAsJsonAsync($"/api/users/{user.Id}/outfits", new
        {
            name = "    ",
            itemIds = new[] { shirt.Id }
        });
        Assert.Equal(HttpStatusCode.BadRequest, whitespaceResponse.StatusCode);
    }

    [Fact]
    public async Task SaveNamedOutfit_WithDuplicateName_Returns400BadRequest()
    {
        var user = await AddUserAsync("Morgan");
        var otherUser = await AddUserAsync("Chris");
        var item1 = await AddItemAsync(user.Id, "Shirt", ItemCategory.Top);
        var item2 = await AddItemAsync(otherUser.Id, "Other Shirt", ItemCategory.Top);

        // First save succeeds
        var firstResponse = await _client.PostAsJsonAsync($"/api/users/{user.Id}/outfits", new
        {
            name = "Office Wear",
            itemIds = new[] { item1.Id }
        });
        Assert.Equal(HttpStatusCode.Created, firstResponse.StatusCode);

        // Second save with exact same name (case-insensitive) fails for the same user
        var duplicateResponse = await _client.PostAsJsonAsync($"/api/users/{user.Id}/outfits", new
        {
            name = "office wear",
            itemIds = new[] { item1.Id }
        });
        Assert.Equal(HttpStatusCode.BadRequest, duplicateResponse.StatusCode);

        // Another user CAN use the same outfit name without conflict
        var otherUserResponse = await _client.PostAsJsonAsync($"/api/users/{otherUser.Id}/outfits", new
        {
            name = "Office Wear",
            itemIds = new[] { item2.Id }
        });
        Assert.Equal(HttpStatusCode.Created, otherUserResponse.StatusCode);
    }

    [Fact]
    public async Task SaveNamedOutfit_WithItemsFromAnotherUser_Returns400BadRequest()
    {
        var user = await AddUserAsync("UserA");
        var other = await AddUserAsync("UserB");
        var foreignItem = await AddItemAsync(other.Id, "UserB's Jacket", ItemCategory.Top);

        var response = await _client.PostAsJsonAsync($"/api/users/{user.Id}/outfits", new
        {
            name = "Borrowed Look",
            itemIds = new[] { foreignItem.Id }
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task SaveNamedOutfit_ForUnknownUser_Returns404NotFound()
    {
        var response = await _client.PostAsJsonAsync("/api/users/999999/outfits", new
        {
            name = "Ghost Outfit"
        });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    private async Task<User> AddUserAsync(string name)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User
        {
            DisplayName = name,
            Email = $"{name.ToLowerInvariant()}-{Guid.NewGuid():N}@example.com"
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    private async Task<ClothingItem> AddItemAsync(int userId, string name, ItemCategory category)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var item = new ClothingItem
        {
            UserId = userId,
            Name = name,
            Category = category
        };
        db.ClothingItems.Add(item);
        await db.SaveChangesAsync();
        return item;
    }
}
