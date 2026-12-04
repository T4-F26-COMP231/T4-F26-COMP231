using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using MyCombo.Api.Data;
using MyCombo.Api.Models;
using MyCombo.Api.Services;

namespace MyCombo.Api.Tests;

// US17 – TSK03: Save the edited tags of an item through the API (PUT /api/wardrobe/{id}).
public class WardrobeItemUpdateApiTests : IClassFixture<IsolatedApiFactory>
{
    private readonly WebApplicationFactory<Program> _factory;
    private readonly FakeBlobStorage _blobs = new();
    private readonly HttpClient _client;

    public WardrobeItemUpdateApiTests(IsolatedApiFactory factory)
    {
        _factory = factory.WithWebHostBuilder(builder =>
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IBlobStorageService>();
                services.AddSingleton<IBlobStorageService>(_blobs);
            }));
        _client = _factory.CreateClient();
    }

    [Fact]
    public async Task Update_SavesTheEditedTags()
    {
        var (userId, itemId) = await AddItemAsync(colour: "Blue");

        var response = await _client.PutAsJsonAsync($"/api/wardrobe/{itemId}", Edited(colour: "Navy"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(itemId, body.GetProperty("id").GetInt32());
        Assert.Equal(userId, body.GetProperty("userId").GetInt32());
        Assert.Equal("Navy", body.GetProperty("colour").GetString());
        Assert.Equal("Striped", body.GetProperty("pattern").GetString());
        Assert.Equal("Slim", body.GetProperty("fit").GetString());
        Assert.Equal("Formal", body.GetProperty("formality").GetString());
        Assert.True(body.GetProperty("isWaterproof").GetBoolean());

        var saved = await FindAsync(itemId);
        Assert.Equal("Navy", saved.Colour);
        Assert.Equal("Striped", saved.Pattern);
        Assert.Equal(ItemFit.Slim, saved.Fit);
        Assert.Equal(ItemFormality.Formal, saved.Formality);
        Assert.True(saved.IsWaterproof);
    }

    [Fact]
    public async Task Update_ChangesTheItemInPlace_WithoutAddingANewOne()
    {
        var (userId, itemId) = await AddItemAsync(colour: "Blue");

        await _client.PutAsJsonAsync($"/api/wardrobe/{itemId}", Edited(colour: "Navy"));

        // The wardrobe still has one item, now with the new tag.
        var items = await _client.GetFromJsonAsync<JsonElement>($"/api/wardrobe?userId={userId}");
        var only = Assert.Single(items.EnumerateArray());
        Assert.Equal(itemId, only.GetProperty("id").GetInt32());
        Assert.Equal("Navy", only.GetProperty("colour").GetString());
    }

    [Fact]
    public async Task Update_KeepsTheNameAndPhoto_WhenTheyAreNotSent()
    {
        var (_, itemId) = await AddItemAsync(colour: "Blue", photoUrl: "https://example.blob/jeans.jpg");

        await _client.PutAsJsonAsync($"/api/wardrobe/{itemId}", Edited(colour: "Navy"));

        var saved = await FindAsync(itemId);
        Assert.Equal("Dark jeans", saved.Name);
        Assert.Equal("https://example.blob/jeans.jpg", saved.PhotoUrl);
        Assert.Empty(_blobs.Deleted);
    }

    [Fact]
    public async Task Update_WithANewPhoto_ReplacesItAndDeletesTheOldOne()
    {
        var (_, itemId) = await AddItemAsync(colour: "Blue", photoUrl: "https://example.blob/old.jpg");

        await _client.PutAsJsonAsync($"/api/wardrobe/{itemId}", Edited(colour: "Navy", photoUrl: "https://example.blob/new.jpg"));

        Assert.Equal("https://example.blob/new.jpg", (await FindAsync(itemId)).PhotoUrl);
        Assert.Equal(["https://example.blob/old.jpg"], _blobs.Deleted);
    }

    [Fact]
    public async Task Update_WithTheUserScopedRoute_SavesTheEditedTags()
    {
        var (userId, itemId) = await AddItemAsync(colour: "Blue");

        var response = await _client.PutAsJsonAsync($"/api/users/{userId}/wardrobe/{itemId}", Edited(colour: "Navy"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Navy", (await FindAsync(itemId)).Colour);
    }

    [Fact]
    public async Task Update_AnotherUsersItem_Returns404AndChangesNothing()
    {
        var (_, itemId) = await AddItemAsync(colour: "Blue");
        var (otherUserId, _) = await AddItemAsync(colour: "Blue");

        var response = await _client.PutAsJsonAsync($"/api/users/{otherUserId}/wardrobe/{itemId}", Edited(colour: "Navy"));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("Blue", (await FindAsync(itemId)).Colour);
    }

    [Fact]
    public async Task Update_AnUnknownItem_Returns404()
    {
        var response = await _client.PutAsJsonAsync("/api/wardrobe/999999", Edited(colour: "Navy"));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Theory]
    [InlineData("""{ "category": "Top", "colour": "Sparkly", "formality": "Casual" }""", "Invalid colour")]
    [InlineData("""{ "category": "Top", "colour": "Navy", "fit": "Huge", "formality": "Casual" }""", null)]
    [InlineData("""{ "colour": "Navy", "formality": "Casual" }""", null)]
    [InlineData("""{ "category": "Top", "colour": "Navy" }""", null)]
    public async Task Update_WithAnInvalidTag_Returns400AndChangesNothing(string json, string? message)
    {
        var (_, itemId) = await AddItemAsync(colour: "Blue");

        var response = await _client.PutAsync(
            $"/api/wardrobe/{itemId}",
            new StringContent(json, System.Text.Encoding.UTF8, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        if (message is not null)
        {
            Assert.Contains(message, await response.Content.ReadAsStringAsync());
        }
        Assert.Equal("Blue", (await FindAsync(itemId)).Colour);
    }

    private static object Edited(string colour, string? photoUrl = null) => new
    {
        category = "Bottom",
        colour,
        pattern = "Striped",
        fit = "Slim",
        formality = "Formal",
        isWaterproof = true,
        photoUrl,
    };

    private async Task<(int UserId, int ItemId)> AddItemAsync(string colour, string? photoUrl = null)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User { DisplayName = "Robin Lee", Email = $"robin-{Guid.NewGuid():N}@example.com" };
        var item = new ClothingItem
        {
            User = user,
            Name = "Dark jeans",
            Category = ItemCategory.Bottom,
            Colour = colour,
            Pattern = "Solid",
            Fit = ItemFit.Regular,
            Formality = ItemFormality.Casual,
            PhotoUrl = photoUrl,
        };
        db.ClothingItems.Add(item);
        await db.SaveChangesAsync();
        return (user.Id, item.Id);
    }

    private async Task<ClothingItem> FindAsync(int itemId)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return await db.ClothingItems.AsNoTracking().SingleAsync(i => i.Id == itemId);
    }

    /// <summary>Records which photos were deleted instead of calling Blob Storage.</summary>
    private sealed class FakeBlobStorage : IBlobStorageService
    {
        public List<string> Deleted { get; } = [];

        public Task<string> UploadAsync(Stream content, string fileName, string contentType, CancellationToken cancellationToken = default) =>
            Task.FromResult($"https://example.blob/{fileName}");

        public Task<(byte[] Content, string ContentType)?> GetLocalAsync(string blobName, CancellationToken cancellationToken = default) =>
            Task.FromResult<(byte[] Content, string ContentType)?>(null);

        public Task<bool> DeleteAsync(string? photoUrl, CancellationToken cancellationToken = default)
        {
            if (photoUrl is not null)
            {
                Deleted.Add(photoUrl);
            }
            return Task.FromResult(true);
        }
    }
}
