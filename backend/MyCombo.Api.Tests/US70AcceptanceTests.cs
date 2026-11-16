using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US70 – As a User Admin, I want to see each user's role in the user directory
// so that I know who has staff access.
//
// Acceptance test (Test 1): Open the user directory.
// Expected outcome: Each user is listed with their role (User, Support, or Admin).
public class US70AcceptanceTests(IsolatedApiFactory factory)
    : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _client = factory.CreateAdminClient();

    [Fact]
    public async Task OpenUserDirectory_EachUserIsListedWithTheirRole()
    {
        // One account of each role, added with unique emails so the test does not
        // depend on the sample data.
        var suffix = Guid.NewGuid().ToString("N")[..8];
        var added = new Dictionary<string, UserRole>
        {
            [$"user-{suffix}@example.com"] = UserRole.User,
            [$"support-{suffix}@example.com"] = UserRole.Support,
            [$"admin-{suffix}@example.com"] = UserRole.Admin,
        };
        await AddUsersAsync(added);

        // Open the directory and page through all of it, as the app does.
        var listed = await ReadWholeDirectoryAsync(pageSize: 2);

        // Every account in the database is listed exactly once, with its own role.
        var expected = await ExpectedRolesByEmailAsync();
        Assert.Equal(expected.Count, listed.Count);
        Assert.Equal(expected.Keys.Order(), listed.Select(u => u.Email).Order());
        Assert.All(listed, u => Assert.Equal(expected[u.Email], u.Role));

        // The three roles appear as User, Support and Admin.
        foreach (var (email, role) in added)
        {
            Assert.Equal(role.ToString(), listed.Single(u => u.Email == email).Role);
        }
    }

    [Fact]
    public async Task OpenUserDirectory_NewAccountIsListedAsRegularUser()
    {
        var email = $"new-{Guid.NewGuid():N}@example.com";
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.Users.Add(new User { DisplayName = "New Account", Email = email });
            await db.SaveChangesAsync();
        }

        var listed = await ReadWholeDirectoryAsync(pageSize: 100);

        Assert.Equal("User", listed.Single(u => u.Email == email).Role);
    }

    private async Task AddUsersAsync(Dictionary<string, UserRole> users)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        foreach (var (email, role) in users)
        {
            db.Users.Add(new User { DisplayName = $"US70 {role}", Email = email, Role = role });
        }
        await db.SaveChangesAsync();
    }

    private async Task<Dictionary<string, string>> ExpectedRolesByEmailAsync()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return await db.Users.AsNoTracking()
            .ToDictionaryAsync(u => u.Email, u => u.Role.ToString());
    }

    private async Task<List<(string Email, string Role)>> ReadWholeDirectoryAsync(int pageSize)
    {
        var users = new List<(string Email, string Role)>();
        int totalCount;
        var page = 1;
        do
        {
            var body = await _client.GetFromJsonAsync<JsonElement>(
                $"/api/admin/users?page={page}&pageSize={pageSize}");
            totalCount = body.GetProperty("totalCount").GetInt32();

            foreach (var user in body.GetProperty("items").EnumerateArray())
            {
                Assert.True(user.TryGetProperty("role", out var role), "Each user must be listed with a role.");
                users.Add((user.GetProperty("email").GetString()!, role.GetString()!));
            }
            page++;
        } while (users.Count < totalCount && page <= 1000);

        return users;
    }
}
