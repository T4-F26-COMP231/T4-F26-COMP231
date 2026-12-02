using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US10 – As a Regular User, I want to take a photo of a clothing item with my phone camera so that I can add it to my digital wardrobe.
//
// Acceptance test (TSK04 - Item Uploading):
// Acceptance test (Test 1): Upload a clothing item photo to Blob Storage through the API.
// Expected outcome: The photo is uploaded to Blob Storage, a valid photo URL is returned, and saving the clothing item associates the PhotoUrl in the digital wardrobe.
public class US10AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task UploadPhoto_WithValidImageFile_ReturnsOkAndBlobUrl()
    {
        using var content = new MultipartFormDataContent();
        var fakeImageBytes = new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46 };
        var fileContent = new ByteArrayContent(fakeImageBytes);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
        content.Add(fileContent, "file", "test-item.jpg");

        var response = await _client.PostAsync("/api/wardrobe/photo", content);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(json.TryGetProperty("photoUrl", out var photoUrlProp));
        var photoUrl = photoUrlProp.GetString();
        Assert.False(string.IsNullOrWhiteSpace(photoUrl));
        Assert.Contains("clothing-items", photoUrl);
        Assert.EndsWith(".jpg", photoUrl);
    }

    [Fact]
    public async Task UploadPhoto_WithMissingOrEmptyFile_ReturnsBadRequest()
    {
        using var content = new MultipartFormDataContent();
        var emptyContent = new ByteArrayContent([]);
        emptyContent.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
        content.Add(emptyContent, "file", "empty.jpg");

        var response = await _client.PostAsync("/api/wardrobe/photo", content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UploadPhoto_WithDisallowedFileExtension_ReturnsBadRequest()
    {
        using var content = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent([0x01, 0x02, 0x03]);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
        content.Add(fileContent, "file", "malicious.exe");

        var response = await _client.PostAsync("/api/wardrobe/photo", content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        Assert.Contains("Allowed formats", body);
    }

    [Fact]
    public async Task UploadPhotoBase64_WithValidBase64Data_ReturnsOkAndBlobUrl()
    {
        var rawBase64 = Convert.ToBase64String(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A });
        var payload = new UploadPhotoBase64Dto
        {
            Base64Data = $"data:image/png;base64,{rawBase64}",
            FileName = "wardrobe-photo.png",
            ContentType = "image/png"
        };

        var response = await _client.PostAsJsonAsync("/api/wardrobe/photo/base64", payload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(json.TryGetProperty("photoUrl", out var photoUrlProp));
        var photoUrl = photoUrlProp.GetString();
        Assert.False(string.IsNullOrWhiteSpace(photoUrl));
        Assert.Contains("clothing-items", photoUrl);
        Assert.EndsWith(".png", photoUrl);
    }

    [Fact]
    public async Task UploadPhotoBase64_WithInvalidBase64_ReturnsBadRequest()
    {
        var payload = new UploadPhotoBase64Dto
        {
            Base64Data = "NotAValidBase64String!!$$$",
            FileName = "wardrobe-photo.jpg",
            ContentType = "image/jpeg"
        };

        var response = await _client.PostAsJsonAsync("/api/wardrobe/photo/base64", payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateWardrobeItem_WithPhotoUrl_PersistsAndReturnsPhotoUrl()
    {
        int alexUserId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var alex = db.Users.First(u => u.DisplayName == "Alex Morgan");
            alexUserId = alex.Id;
        }

        var expectedPhotoUrl = "https://mycombostorage.blob.core.windows.net/clothing-items/alex-shirt.jpg";
        var payload = new CreateWardrobeItemDto
        {
            UserId = alexUserId,
            Name = "Alex Casual Shirt",
            PhotoUrl = expectedPhotoUrl,
            Category = ItemCategory.Top,
            Colour = "Blue",
            Pattern = "Solid",
            Fit = ItemFit.Regular,
            Formality = ItemFormality.Casual
        };

        var response = await _client.PostAsJsonAsync("/api/wardrobe", payload);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(expectedPhotoUrl, json.GetProperty("photoUrl").GetString());

        var itemId = json.GetProperty("id").GetInt32();
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var item = await db.ClothingItems.FindAsync(itemId);
            Assert.NotNull(item);
            Assert.Equal(expectedPhotoUrl, item.PhotoUrl);
            Assert.Equal(ItemCategory.Top, item.Category);
        }
    }

    [Fact]
    public async Task UploadPhoto_ThenGetLocalPhoto_ServesUploadedImageBytes()
    {
        var imageBytes = new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A };
        var payload = new UploadPhotoBase64Dto
        {
            Base64Data = $"data:image/png;base64,{Convert.ToBase64String(imageBytes)}",
            FileName = "served-photo.png",
            ContentType = "image/png"
        };

        var uploadRes = await _client.PostAsJsonAsync("/api/wardrobe/photo/base64", payload);
        Assert.Equal(HttpStatusCode.OK, uploadRes.StatusCode);
        var json = await uploadRes.Content.ReadFromJsonAsync<JsonElement>();
        var photoUrl = json.GetProperty("photoUrl").GetString()!;
        var relativePath = new Uri(photoUrl).PathAndQuery;

        var getRes = await _client.GetAsync(relativePath);
        Assert.Equal(HttpStatusCode.OK, getRes.StatusCode);
        Assert.Equal("image/png", getRes.Content.Headers.ContentType?.MediaType);
        Assert.Equal(imageBytes, await getRes.Content.ReadAsByteArrayAsync());
    }
}
