using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US72 – TSK01: the Unlock button's endpoint, which lets a locked account sign in again.
public class AccountUnlockApiTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _admin = factory.CreateAdminClient();

    [Fact]
    public async Task Unlock_UnlocksALockedAccount()
    {
        var userId = await AddUserAsync(locked: true);

        var response = await _admin.PostAsync($"/api/admin/users/{userId}/unlock", null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(userId, body.GetProperty("userId").GetInt32());
        Assert.False(body.GetProperty("isLocked").GetBoolean());
        Assert.Equal(JsonValueKind.Null, body.GetProperty("lockedAt").ValueKind);

        var profile = await _admin.GetFromJsonAsync<JsonElement>($"/api/admin/users/{userId}");
        Assert.False(profile.GetProperty("isLocked").GetBoolean());
        Assert.Equal(JsonValueKind.Null, profile.GetProperty("lockedAt").ValueKind);
    }

    [Fact]
    public async Task AfterUnlocking_TheUserCanSignInAgain()
    {
        var userId = await AddUserAsync(locked: true);
        var user = factory.CreateClientAs(userId);
        Assert.Equal(HttpStatusCode.Unauthorized, (await user.GetAsync("/api/auth/me")).StatusCode);

        await _admin.PostAsync($"/api/admin/users/{userId}/unlock", null);
        var response = await user.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var me = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(userId, me.GetProperty("id").GetInt32());
    }

    [Fact]
    public async Task AStaffAccount_GetsItsPermissionsBackAfterUnlocking()
    {
        var userId = await AddUserAsync(locked: true, UserRole.Support, Permission.ViewTickets);

        await _admin.PostAsync($"/api/admin/users/{userId}/unlock", null);
        var me = await factory.CreateClientAs(userId).GetFromJsonAsync<JsonElement>("/api/auth/me");

        Assert.Equal("Support", me.GetProperty("role").GetString());
        Assert.Equal(["ViewTickets"], me.GetProperty("permissions").EnumerateArray().Select(p => p.GetString()));
    }

    [Fact]
    public async Task LockThenUnlock_RestoresSignIn()
    {
        var userId = await AddUserAsync(locked: false);
        var user = factory.CreateClientAs(userId);

        await _admin.PostAsync($"/api/admin/users/{userId}/lock", null);
        Assert.Equal(HttpStatusCode.Unauthorized, (await user.GetAsync("/api/auth/me")).StatusCode);
        await _admin.PostAsync($"/api/admin/users/{userId}/unlock", null);

        Assert.Equal(HttpStatusCode.OK, (await user.GetAsync("/api/auth/me")).StatusCode);
        // It can be locked again later.
        Assert.Equal(HttpStatusCode.OK, (await _admin.PostAsync($"/api/admin/users/{userId}/lock", null)).StatusCode);
    }

    [Fact]
    public async Task UnlockingAnAccountThatIsNotLocked_Returns409()
    {
        var userId = await AddUserAsync(locked: false);

        var response = await _admin.PostAsync($"/api/admin/users/{userId}/unlock", null);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Contains("not locked", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task UnlockingAnUnknownUser_Returns404()
    {
        var response = await _admin.PostAsync("/api/admin/users/999999/unlock", null);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task OnlyCallersWithManageAccounts_CanUnlock()
    {
        var userId = await AddUserAsync(locked: true);
        var sam = factory.CreateClientAs(factory.UserIdByEmail("sam@example.com"));

        var asSupport = await sam.PostAsync($"/api/admin/users/{userId}/unlock", null);
        var signedOut = await factory.CreateClient().PostAsync($"/api/admin/users/{userId}/unlock", null);
        // A locked user cannot unlock themselves: they cannot sign in.
        var asThemselves = await factory.CreateClientAs(userId).PostAsync($"/api/admin/users/{userId}/unlock", null);

        Assert.Equal(HttpStatusCode.Forbidden, asSupport.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, signedOut.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, asThemselves.StatusCode);
        var profile = await _admin.GetFromJsonAsync<JsonElement>($"/api/admin/users/{userId}");
        Assert.True(profile.GetProperty("isLocked").GetBoolean());
    }

    private async Task<int> AddUserAsync(bool locked, UserRole role = UserRole.User, params Permission[] permissions)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User
        {
            DisplayName = "Morgan Reyes",
            Email = $"morgan-{Guid.NewGuid():N}@example.com",
            Role = role,
            LockedAt = locked ? DateTime.UtcNow.AddHours(-1) : null,
            Permissions = permissions.Select(p => new UserPermission { Permission = p }).ToList(),
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user.Id;
    }
}
