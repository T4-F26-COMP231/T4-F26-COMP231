using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US82 – As a User Admin, I want to edit a user's permissions.
//
// Acceptance test (Test 1): Change a user's role assignment and save.
// Expected outcome: User permissions update and restrict/grant access accordingly.
public class US82AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private const string UserDirectory = "/api/admin/users";
    private const string PermissionCatalog = "/api/admin/permissions";

    private readonly HttpClient _admin = factory.CreateAdminClient();

    [Fact]
    public async Task RevokeAPermissionAndSave_AccessIsRestrictedAndOtherPermissionsKeepWorking()
    {
        // Another User Admin who can currently view the user directory.
        var taylorId = await AddUserAsync("Taylor", UserRole.Admin, RolePermissions.For(UserRole.Admin).ToArray());
        var taylor = factory.CreateClientAs(taylorId);
        Assert.Equal(HttpStatusCode.OK, (await taylor.GetAsync(UserDirectory)).StatusCode);

        // The User Admin revokes "View users" and saves.
        var save = await SaveAsync(taylorId, UserRole.Admin, Permission.ManageAccounts, Permission.EditPermissions);
        Assert.Equal(HttpStatusCode.OK, save.StatusCode);

        // The saved permissions are updated...
        await AssertSavedAsync(taylorId, "Admin", ["ManageAccounts", "EditPermissions"]);

        // ...access to the user directory is restricted straight away...
        Assert.Equal(HttpStatusCode.Forbidden, (await taylor.GetAsync(UserDirectory)).StatusCode);

        // ...and the permissions that were kept still work.
        Assert.Equal(HttpStatusCode.OK, (await taylor.GetAsync(PermissionCatalog)).StatusCode);

        // Granting the permission again restores access.
        await SaveAsync(taylorId, UserRole.Admin, RolePermissions.For(UserRole.Admin).ToArray());
        Assert.Equal(HttpStatusCode.OK, (await taylor.GetAsync(UserDirectory)).StatusCode);
    }

    [Fact]
    public async Task ChangeRoleAssignmentAndSave_AccessIsGrantedThenRestricted()
    {
        // A regular user has no access to the admin console.
        var caseyId = await AddUserAsync("Casey", UserRole.User);
        var casey = factory.CreateClientAs(caseyId);
        Assert.Equal(HttpStatusCode.Forbidden, (await casey.GetAsync(UserDirectory)).StatusCode);

        // The User Admin makes Casey an Admin who can only view users, and saves.
        Assert.Equal(HttpStatusCode.OK, (await SaveAsync(caseyId, UserRole.Admin, Permission.ViewUsers)).StatusCode);
        await AssertSavedAsync(caseyId, "Admin", ["ViewUsers"]);

        // Casey can now view users, but still cannot edit permissions.
        Assert.Equal(HttpStatusCode.OK, (await casey.GetAsync(UserDirectory)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await casey.GetAsync(PermissionCatalog)).StatusCode);

        // Changing Casey back to a regular user removes the access again.
        Assert.Equal(HttpStatusCode.OK, (await SaveAsync(caseyId, UserRole.User)).StatusCode);
        await AssertSavedAsync(caseyId, "User", []);
        Assert.Equal(HttpStatusCode.Forbidden, (await casey.GetAsync(UserDirectory)).StatusCode);
    }

    private async Task<int> AddUserAsync(string name, UserRole role, params Permission[] permissions)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = new User
        {
            DisplayName = name,
            Email = $"{name.ToLowerInvariant()}-{Guid.NewGuid():N}@example.com",
            Role = role,
            Permissions = permissions.Select(p => new UserPermission { Permission = p }).ToList(),
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user.Id;
    }

    private Task<HttpResponseMessage> SaveAsync(int userId, UserRole role, params Permission[] permissions) =>
        _admin.PutAsJsonAsync($"/api/admin/users/{userId}/permissions",
            new { role = role.ToString(), permissions = permissions.Select(p => p.ToString()) });

    private async Task AssertSavedAsync(int userId, string role, string[] permissions)
    {
        var saved = await _admin.GetFromJsonAsync<JsonElement>($"/api/admin/users/{userId}/permissions");
        Assert.Equal(role, saved.GetProperty("role").GetString());
        Assert.Equal(permissions, saved.GetProperty("permissions").EnumerateArray().Select(p => p.GetString()!));
    }
}
