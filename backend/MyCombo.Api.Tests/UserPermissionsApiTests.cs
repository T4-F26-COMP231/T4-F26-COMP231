using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US82 – TSK02: save a user's role and permissions, and enforce permissions in the API.
public class UserPermissionsApiTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    // ---- Who can call --------------------------------------------------------------

    [Fact]
    public async Task NotSignedIn_Returns401()
    {
        var client = factory.CreateClient();

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/admin/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/admin/permissions")).StatusCode);
    }

    [Fact]
    public async Task UnknownCaller_Returns401()
    {
        var client = factory.CreateClientAs(999999);

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/admin/users")).StatusCode);
    }

    [Fact]
    public async Task RegularUser_CannotUseAdminEndpoints()
    {
        var user = factory.CreateClientAs(await AddUserAsync(UserRole.User));

        Assert.Equal(HttpStatusCode.Forbidden, (await user.GetAsync("/api/admin/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await user.GetAsync("/api/admin/permissions")).StatusCode);
    }

    [Fact]
    public async Task SupportStaff_CannotEditPermissions()
    {
        var support = factory.CreateClientAs(await AddUserAsync(UserRole.Support));
        var targetId = await AddUserAsync(UserRole.Support);

        var response = await PutAsync(support, targetId, UserRole.Support, []);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    // ---- Reading -------------------------------------------------------------------

    [Fact]
    public async Task RolePermissions_ListWhatEachRoleCanHold()
    {
        var body = await factory.CreateAdminClient().GetFromJsonAsync<JsonElement>("/api/admin/permissions");
        var byRole = body.EnumerateArray().ToDictionary(
            r => r.GetProperty("role").GetString()!,
            r => r.GetProperty("permissions").EnumerateArray().Select(p => p.GetString()).ToList());

        Assert.Empty(byRole["User"]);
        Assert.Equal(["ViewTickets", "ReplyToTickets"], byRole["Support"]);
        Assert.Equal(["ViewUsers", "ManageAccounts", "EditPermissions"], byRole["Admin"]);
    }

    [Fact]
    public async Task GetPermissions_ReturnsRoleAndPermissions()
    {
        var targetId = await AddUserAsync(UserRole.Support, Permission.ReplyToTickets, Permission.ViewTickets);

        var (role, permissions) = await GetAsync(factory.CreateAdminClient(), targetId);

        Assert.Equal("Support", role);
        Assert.Equal(["ViewTickets", "ReplyToTickets"], permissions);
    }

    [Fact]
    public async Task UnknownUser_Returns404()
    {
        var admin = factory.CreateAdminClient();

        Assert.Equal(HttpStatusCode.NotFound, (await admin.GetAsync("/api/admin/users/999999/permissions")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await PutAsync(admin, 999999, UserRole.User, [])).StatusCode);
    }

    // ---- Saving --------------------------------------------------------------------

    [Fact]
    public async Task RevokingAPermission_IsSaved()
    {
        var admin = factory.CreateAdminClient();
        var targetId = await AddUserAsync(UserRole.Support, Permission.ViewTickets, Permission.ReplyToTickets);

        var response = await PutAsync(admin, targetId, UserRole.Support, [Permission.ViewTickets]);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        await AssertSavedAsync(admin, targetId, "Support", ["ViewTickets"]);
    }

    [Fact]
    public async Task ChangingRole_SavesRoleAndPermissions()
    {
        var admin = factory.CreateAdminClient();
        var targetId = await AddUserAsync(UserRole.User);

        var response = await PutAsync(admin, targetId, UserRole.Support, [Permission.ViewTickets, Permission.ReplyToTickets]);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        await AssertSavedAsync(admin, targetId, "Support", ["ViewTickets", "ReplyToTickets"]);
    }

    [Fact]
    public async Task PermissionOutsideTheRole_IsRejectedAndNothingChanges()
    {
        var admin = factory.CreateAdminClient();
        var targetId = await AddUserAsync(UserRole.Support, Permission.ViewTickets);

        var response = await PutAsync(admin, targetId, UserRole.Support, [Permission.ViewTickets, Permission.ViewUsers]);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        await AssertSavedAsync(admin, targetId, "Support", ["ViewTickets"]);
    }

    [Theory]
    [InlineData("""{ "role": "Support", "permissions": null }""")]
    [InlineData("""{ "role": "Support" }""")]
    [InlineData("""{ "role": "Boss", "permissions": [] }""")]
    [InlineData("""{ "role": "Support", "permissions": ["DeleteEverything"] }""")]
    public async Task InvalidRequest_Returns400(string json)
    {
        var targetId = await AddUserAsync(UserRole.Support, Permission.ViewTickets);

        var response = await factory.CreateAdminClient().PutAsync($"/api/admin/users/{targetId}/permissions",
            new StringContent(json, System.Text.Encoding.UTF8, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task AdminCannotRemoveTheirOwnEditPermissions()
    {
        var adminId = await AddUserAsync(UserRole.Admin, RolePermissions.For(UserRole.Admin).ToArray());
        var admin = factory.CreateClientAs(adminId);

        var response = await PutAsync(admin, adminId, UserRole.Admin, [Permission.ViewUsers]);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("EditPermissions", (await GetAsync(admin, adminId)).Permissions);
    }

    // ---- Enforcing -----------------------------------------------------------------

    [Fact]
    public async Task RevokedPermission_IsEnforcedOnTheNextRequest_AndGrantingRestoresIt()
    {
        var admin = factory.CreateAdminClient();
        var otherAdminId = await AddUserAsync(UserRole.Admin, RolePermissions.For(UserRole.Admin).ToArray());
        var otherAdmin = factory.CreateClientAs(otherAdminId);
        Assert.Equal(HttpStatusCode.OK, (await otherAdmin.GetAsync("/api/admin/users")).StatusCode);

        await PutAsync(admin, otherAdminId, UserRole.Admin, [Permission.ManageAccounts, Permission.EditPermissions]);
        Assert.Equal(HttpStatusCode.Forbidden, (await otherAdmin.GetAsync("/api/admin/users")).StatusCode);

        await PutAsync(admin, otherAdminId, UserRole.Admin, RolePermissions.For(UserRole.Admin).ToArray());
        Assert.Equal(HttpStatusCode.OK, (await otherAdmin.GetAsync("/api/admin/users")).StatusCode);
    }

    // ---- Helpers -------------------------------------------------------------------

    private async Task<int> AddUserAsync(UserRole role, params Permission[] permissions)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User
        {
            DisplayName = $"{role} tester",
            Email = $"perm-{Guid.NewGuid():N}@example.com",
            Role = role,
            Permissions = permissions.Select(p => new UserPermission { Permission = p }).ToList(),
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user.Id;
    }

    private static Task<HttpResponseMessage> PutAsync(HttpClient client, int userId, UserRole role, Permission[] permissions) =>
        client.PutAsJsonAsync($"/api/admin/users/{userId}/permissions",
            new { role = role.ToString(), permissions = permissions.Select(p => p.ToString()) });

    private static async Task AssertSavedAsync(HttpClient client, int userId, string role, string[] permissions)
    {
        var saved = await GetAsync(client, userId);
        Assert.Equal(role, saved.Role);
        Assert.Equal(permissions, saved.Permissions);
    }

    private static async Task<(string Role, List<string> Permissions)> GetAsync(HttpClient client, int userId)
    {
        var response = await client.GetAsync($"/api/admin/users/{userId}/permissions");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        return (body.GetProperty("role").GetString()!,
            body.GetProperty("permissions").EnumerateArray().Select(p => p.GetString()!).ToList());
    }
}
