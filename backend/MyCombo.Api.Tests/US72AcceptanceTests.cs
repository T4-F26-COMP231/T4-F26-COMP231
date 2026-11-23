using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Auth;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US72 – As a User Admin, I want to unlock a locked account so that the user can sign in again.
//
// Acceptance test (Test 1): Unlock the account, then sign in as that user.
// Expected outcome: Sign-in succeeds.
// Note: Available only for locked accounts.
//
// The Unlock account button on the user's profile calls POST /api/admin/users/{id}/unlock.
// Signing in is GET /api/auth/me, which the app calls first after sign-in.
public class US72AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _admin = factory.CreateAdminClient();

    [Fact]
    public async Task UnlockTheAccountThenSignInAsThatUser_SignInSucceeds()
    {
        // A user whose account a User Admin locked (US71).
        var (userId, email) = await AddUserAsync();
        var user = factory.CreateClientAs(userId);
        Assert.Equal(HttpStatusCode.OK, (await _admin.PostAsync($"/api/admin/users/{userId}/lock", null)).StatusCode);
        var refused = await user.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, refused.StatusCode);
        Assert.Contains(DevUserHeaderHandler.AccountLockedMessage, await refused.Content.ReadAsStringAsync());

        // Unlock the account.
        var unlock = await _admin.PostAsync($"/api/admin/users/{userId}/unlock", null);
        Assert.Equal(HttpStatusCode.OK, unlock.StatusCode);

        // Sign in as that user: sign-in succeeds.
        var response = await user.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var me = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(userId, me.GetProperty("id").GetInt32());
        Assert.Equal(email, me.GetProperty("email").GetString());

        // They can use the app again, e.g. their wardrobe.
        Assert.Equal(HttpStatusCode.OK, (await user.GetAsync("/api/wardrobe")).StatusCode);

        // The admin sees the account as unlocked on the profile and in the directory.
        var profile = await _admin.GetFromJsonAsync<JsonElement>($"/api/admin/users/{userId}");
        Assert.False(profile.GetProperty("isLocked").GetBoolean());
        Assert.Equal(JsonValueKind.Null, profile.GetProperty("lockedAt").ValueKind);
        var row = (await ReadWholeDirectoryAsync()).Single(u => u.GetProperty("id").GetInt32() == userId);
        Assert.False(row.GetProperty("isLocked").GetBoolean());
    }

    [Fact]
    public async Task UnlockIsAvailableOnlyForLockedAccounts()
    {
        var (userId, _) = await AddUserAsync();

        // An account that is not locked cannot be unlocked, and nothing changes.
        var response = await _admin.PostAsync($"/api/admin/users/{userId}/unlock", null);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Contains("not locked", await response.Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.OK, (await factory.CreateClientAs(userId).GetAsync("/api/auth/me")).StatusCode);
    }

    [Fact]
    public async Task UnlockingTwice_TheSecondUnlockIsRefused()
    {
        var (userId, _) = await AddUserAsync();
        await _admin.PostAsync($"/api/admin/users/{userId}/lock", null);

        var first = await _admin.PostAsync($"/api/admin/users/{userId}/unlock", null);
        var second = await _admin.PostAsync($"/api/admin/users/{userId}/unlock", null);

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await factory.CreateClientAs(userId).GetAsync("/api/auth/me")).StatusCode);
    }

    [Fact]
    public async Task OnlyAUserAdminCanUnlock_TheAccountStaysLockedOtherwise()
    {
        var (userId, _) = await AddUserAsync();
        await _admin.PostAsync($"/api/admin/users/{userId}/lock", null);
        var sam = factory.CreateClientAs(factory.UserIdByEmail("sam@example.com"));

        var asSupport = await sam.PostAsync($"/api/admin/users/{userId}/unlock", null);

        Assert.Equal(HttpStatusCode.Forbidden, asSupport.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.CreateClientAs(userId).GetAsync("/api/auth/me")).StatusCode);
    }

    private async Task<(int Id, string Email)> AddUserAsync()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User { DisplayName = "Casey Brooks", Email = $"casey-{Guid.NewGuid():N}@example.com" };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return (user.Id, user.Email);
    }

    /// <summary>Every row of the user directory, paged as the app does.</summary>
    private async Task<List<JsonElement>> ReadWholeDirectoryAsync()
    {
        var rows = new List<JsonElement>();
        for (var page = 1; ; page++)
        {
            var body = await _admin.GetFromJsonAsync<JsonElement>($"/api/admin/users?page={page}&pageSize=20");
            rows.AddRange(body.GetProperty("items").EnumerateArray());
            if (rows.Count >= body.GetProperty("totalCount").GetInt32())
            {
                return rows;
            }
        }
    }
}
