using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Auth;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US71 – As a User Admin, I want to lock a user account so that the account cannot sign in
// while a problem is investigated.
//
// Acceptance test (Test 1): Lock a user account, then try to sign in as that user.
// Expected outcome: Sign-in is refused with an "account locked" message.
// Note: Locking ends the user's active sessions.
//
// The Lock button on the user's profile calls POST /api/admin/users/{id}/lock.
// Signing in is GET /api/auth/me, which the app calls first after sign-in.
public class US71AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _admin = factory.CreateAdminClient();

    [Fact]
    public async Task LockAUserAccountThenTryToSignIn_SignInIsRefusedWithAnAccountLockedMessage()
    {
        var (userId, _) = await AddUserAsync();
        Assert.Equal(HttpStatusCode.OK, (await factory.CreateClientAs(userId).GetAsync("/api/auth/me")).StatusCode);

        // Lock the user's account.
        var lockResponse = await _admin.PostAsync($"/api/admin/users/{userId}/lock", null);
        Assert.Equal(HttpStatusCode.OK, lockResponse.StatusCode);

        // Try to sign in as that user: sign-in is refused with an "account locked" message.
        var response = await factory.CreateClientAs(userId).GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Account locked", problem.GetProperty("title").GetString());
        Assert.Equal(DevUserHeaderHandler.AccountLockedMessage, problem.GetProperty("detail").GetString());
        Assert.Equal(401, problem.GetProperty("status").GetInt32());

        // The admin sees the account as locked on the profile and in the directory.
        var profile = await _admin.GetFromJsonAsync<JsonElement>($"/api/admin/users/{userId}");
        Assert.True(profile.GetProperty("isLocked").GetBoolean());
        Assert.NotEqual(JsonValueKind.Null, profile.GetProperty("lockedAt").ValueKind);
        var row = (await ReadWholeDirectoryAsync()).Single(u => u.GetProperty("id").GetInt32() == userId);
        Assert.True(row.GetProperty("isLocked").GetBoolean());
    }

    [Fact]
    public async Task LockingEndsTheUsersActiveSession()
    {
        // The user is signed in.
        var (userId, _) = await AddUserAsync();
        var session = factory.CreateClientAs(userId);
        Assert.Equal(HttpStatusCode.OK, (await session.GetAsync("/api/auth/me")).StatusCode);

        await _admin.PostAsync($"/api/admin/users/{userId}/lock", null);

        // Their next request, on the same session, is refused with the locked message.
        var response = await session.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Contains(DevUserHeaderHandler.AccountLockedMessage, await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task ALockedStaffAccount_LosesItsStaffAccessToo()
    {
        var (userId, _) = await AddUserAsync(UserRole.Support, Permission.ViewTickets);
        var staff = factory.CreateClientAs(userId);

        await _admin.PostAsync($"/api/admin/users/{userId}/lock", null);

        Assert.Equal(HttpStatusCode.Unauthorized, (await staff.GetAsync("/api/auth/me")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await staff.GetAsync("/api/admin/users")).StatusCode);
    }

    [Fact]
    public async Task OnlyTheLockedAccountIsRefused_OthersCanStillSignIn()
    {
        var (lockedId, _) = await AddUserAsync();
        var (otherId, otherEmail) = await AddUserAsync();

        await _admin.PostAsync($"/api/admin/users/{lockedId}/lock", null);

        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.CreateClientAs(lockedId).GetAsync("/api/auth/me")).StatusCode);
        var me = await factory.CreateClientAs(otherId).GetFromJsonAsync<JsonElement>("/api/auth/me");
        Assert.Equal(otherEmail, me.GetProperty("email").GetString());
        Assert.Equal(HttpStatusCode.OK, (await _admin.GetAsync("/api/auth/me")).StatusCode);
    }

    [Fact]
    public async Task OnlyAUserAdminCanLock_TheUserCanStillSignInOtherwise()
    {
        var (userId, _) = await AddUserAsync();
        var sam = factory.CreateClientAs(factory.UserIdByEmail("sam@example.com"));

        var asSupport = await sam.PostAsync($"/api/admin/users/{userId}/lock", null);

        Assert.Equal(HttpStatusCode.Forbidden, asSupport.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await factory.CreateClientAs(userId).GetAsync("/api/auth/me")).StatusCode);
    }

    private async Task<(int Id, string Email)> AddUserAsync(UserRole role = UserRole.User, params Permission[] permissions)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User
        {
            DisplayName = "Jamie Ortiz",
            Email = $"jamie-{Guid.NewGuid():N}@example.com",
            Role = role,
            Permissions = permissions.Select(p => new UserPermission { Permission = p }).ToList(),
        };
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
