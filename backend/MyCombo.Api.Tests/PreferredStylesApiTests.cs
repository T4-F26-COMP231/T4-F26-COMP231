using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US07 – Save the preferred styles chosen on the Account screen through the API.
public class PreferredStylesApiTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task NewUser_HasNoPreferredStyles()
    {
        var userId = await AddUserAsync();

        Assert.Empty(await GetStylesAsync(userId));
    }

    [Fact]
    public async Task SavedStyles_AreReturnedAndStored()
    {
        var userId = await AddUserAsync();

        var response = await PutStylesAsync(userId, """{ "styles": ["Minimal", "SmartCasual"] }""");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(["SmartCasual", "Minimal"], await ReadStylesAsync(response));
        Assert.Equal(["SmartCasual", "Minimal"], await GetStylesAsync(userId));

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var stored = await db.UserPreferredStyles.Where(p => p.UserId == userId).Select(p => p.Style).ToListAsync();
        Assert.Equal([ItemStyle.SmartCasual, ItemStyle.Minimal], stored.Order());
    }

    [Fact]
    public async Task Saving_ReplacesPreviousStyles()
    {
        var userId = await AddUserAsync();
        await PutStylesAsync(userId, """{ "styles": ["SmartCasual", "Classic"] }""");

        await PutStylesAsync(userId, """{ "styles": ["Minimal"] }""");

        Assert.Equal(["Minimal"], await GetStylesAsync(userId));
    }

    [Fact]
    public async Task SavingEmptyList_ClearsStyles()
    {
        var userId = await AddUserAsync();
        await PutStylesAsync(userId, """{ "styles": ["Classic"] }""");

        var response = await PutStylesAsync(userId, """{ "styles": [] }""");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Empty(await GetStylesAsync(userId));
    }

    [Fact]
    public async Task DuplicateStyles_AreSavedOnce()
    {
        var userId = await AddUserAsync();

        var response = await PutStylesAsync(userId, """{ "styles": ["Classic", "Classic"] }""");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(["Classic"], await GetStylesAsync(userId));
    }

    [Theory]
    [InlineData("""{ "styles": ["Sporty"] }""")]
    [InlineData("""{ "styles": null }""")]
    [InlineData("""{ }""")]
    public async Task InvalidRequest_IsRejectedAndKeepsSavedStyles(string body)
    {
        var userId = await AddUserAsync();
        await PutStylesAsync(userId, """{ "styles": ["Classic"] }""");

        var response = await PutStylesAsync(userId, body);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["Classic"], await GetStylesAsync(userId));
    }

    [Fact]
    public async Task UnknownUser_ReturnsNotFound()
    {
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync("/api/users/999999/preferred-styles")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await PutStylesAsync(999999, """{ "styles": [] }""")).StatusCode);
    }

    private async Task<int> AddUserAsync()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User { DisplayName = "Style Tester", Email = $"style-{Guid.NewGuid():N}@example.com" };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user.Id;
    }

    private Task<HttpResponseMessage> PutStylesAsync(int userId, string json) =>
        _client.PutAsync($"/api/users/{userId}/preferred-styles",
            new StringContent(json, System.Text.Encoding.UTF8, "application/json"));

    private async Task<List<string>> GetStylesAsync(int userId) =>
        await ReadStylesAsync(await _client.GetAsync($"/api/users/{userId}/preferred-styles"));

    private static async Task<List<string>> ReadStylesAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        return body.GetProperty("styles").EnumerateArray().Select(s => s.GetString()!).ToList();
    }
}
