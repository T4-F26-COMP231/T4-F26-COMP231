using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US71 – TSK01: the Lock button's endpoint, and blocking sign-in for locked accounts.
public class AccountLockApiTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _admin = factory.CreateAdminClient();

    [Fact]
    public async Task Lock_LocksTheAccount()
    {
        var userId = await AddUserAsync();

        var response = await _admin.PostAsync($"/api/admin/users/{userId}/lock", null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(userId, body.GetProperty("userId").GetInt32());
        Assert.True(body.GetProperty("isLocked").GetBoolean());
        Assert.NotEqual(JsonValueKind.Null, body.GetProperty("lockedAt").ValueKind);

        // The directory and the profile both show the lock.
        var profile = await _admin.GetFromJsonAsync<JsonElement>($"/api/admin/users/{userId}");
        Assert.True(profile.GetProperty("isLocked").GetBoolean());
        var row = await DirectoryRowAsync(userId);
        Assert.True(row.GetProperty("isLocked").GetBoolean());
    }

    [Fact]
    public async Task ALockedAccount_CannotSignIn()
    {
        var userId = await AddUserAsync();
        var user = factory.CreateClientAs(userId);
        Assert.Equal(HttpStatusCode.OK, (await user.GetAsync("/api/auth/me")).StatusCode);

        await _admin.PostAsync($"/api/admin/users/{userId}/lock", null);
        var response = await user.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Account locked", problem.GetProperty("title").GetString());
        Assert.Contains("locked", problem.GetProperty("detail").GetString());
    }

    [Fact]
    public async Task LockingAStaffAccount_EndsTheirActiveSession()
    {
        var userId = await AddUserAsync(UserRole.Support, Permission.ViewTickets);
        var staff = factory.CreateClientAs(userId);
        Assert.Equal(HttpStatusCode.OK, (await staff.GetAsync("/api/auth/me")).StatusCode);

        await _admin.PostAsync($"/api/admin/users/{userId}/lock", null);

        // The same client, already signed in, is refused on its next request.
        Assert.Equal(HttpStatusCode.Unauthorized, (await staff.GetAsync("/api/auth/me")).StatusCode);
    }

    [Fact]
    public async Task OtherAccounts_CanStillSignIn()
    {
        await _admin.PostAsync($"/api/admin/users/{await AddUserAsync()}/lock", null);

        var chris = factory.CreateClientAs(factory.UserIdByEmail("chris@example.com"));

        Assert.Equal(HttpStatusCode.OK, (await chris.GetAsync("/api/auth/me")).StatusCode);
    }

    [Fact]
    public async Task SignInCheck_ReturnsTheSignedInUser()
    {
        var me = await _admin.GetFromJsonAsync<JsonElement>("/api/auth/me");

        Assert.Equal("Jordan Patel", me.GetProperty("displayName").GetString());
        Assert.Equal("Admin", me.GetProperty("role").GetString());
        Assert.Contains("ManageAccounts", me.GetProperty("permissions").EnumerateArray().Select(p => p.GetString()));
    }

    [Fact]
    public async Task SignInCheck_WithoutSigningIn_Returns401()
    {
        var response = await factory.CreateClient().GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task LockingAnAlreadyLockedAccount_Returns409()
    {
        var userId = await AddUserAsync();
        await _admin.PostAsync($"/api/admin/users/{userId}/lock", null);

        var response = await _admin.PostAsync($"/api/admin/users/{userId}/lock", null);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task AnAdmin_CannotLockTheirOwnAccount()
    {
        var response = await _admin.PostAsync($"/api/admin/users/{factory.UserIdByEmail(TestAuth.AdminEmail)}/lock", null);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await _admin.GetAsync("/api/auth/me")).StatusCode);
    }

    [Fact]
    public async Task LockingAnUnknownUser_Returns404()
    {
        var response = await _admin.PostAsync("/api/admin/users/999999/lock", null);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task OnlyCallersWithManageAccounts_CanLock()
    {
        var userId = await AddUserAsync();
        var sam = factory.CreateClientAs(factory.UserIdByEmail("sam@example.com"));

        var asSupport = await sam.PostAsync($"/api/admin/users/{userId}/lock", null);
        var signedOut = await factory.CreateClient().PostAsync($"/api/admin/users/{userId}/lock", null);

        Assert.Equal(HttpStatusCode.Forbidden, asSupport.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, signedOut.StatusCode);
        Assert.False((await DirectoryRowAsync(userId)).GetProperty("isLocked").GetBoolean());
    }

    private async Task<int> AddUserAsync(UserRole role = UserRole.User, params Permission[] permissions)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User
        {
            DisplayName = "Taylor Kim",
            Email = $"taylor-{Guid.NewGuid():N}@example.com",
            Role = role,
            Permissions = permissions.Select(p => new UserPermission { Permission = p }).ToList(),
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user.Id;
    }

    private async Task<JsonElement> DirectoryRowAsync(int userId)
    {
        for (var page = 1; ; page++)
        {
            var body = await _admin.GetFromJsonAsync<JsonElement>($"/api/admin/users?page={page}&pageSize=100");
            var items = body.GetProperty("items").EnumerateArray().ToList();
            var row = items.FirstOrDefault(u => u.GetProperty("id").GetInt32() == userId);
            if (row.ValueKind != JsonValueKind.Undefined)
            {
                return row;
            }
            Assert.NotEmpty(items);
        }
    }
}
