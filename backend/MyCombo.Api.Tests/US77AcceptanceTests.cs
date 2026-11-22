using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US77 – As a User Admin, I want to view a list of all app users.
//
// Acceptance test (Test 1): Open the user directory as a User Admin.
// Expected outcome: A paged list of all app users is displayed, including each user's
// name, email, and role, with accurate pagination metadata. Staff/Admin access is enforced.
public class US77AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private const string UsersEndpoint = "/api/admin/users";
    private readonly HttpClient _admin = factory.CreateAdminClient();

    [Fact]
    public async Task OpenUserDirectory_AsUserAdmin_ListsAllUsersWithPaginationMetadata()
    {
        // Add users with unique emails to test across multiple roles
        var suffix = Guid.NewGuid().ToString("N")[..8];
        var usersToAdd = new[]
        {
            new User { DisplayName = $"Alpha User {suffix}", Email = $"alpha-{suffix}@example.com", Role = UserRole.User },
            new User { DisplayName = $"Beta Support {suffix}", Email = $"beta-{suffix}@example.com", Role = UserRole.Support },
            new User { DisplayName = $"Gamma Admin {suffix}", Email = $"gamma-{suffix}@example.com", Role = UserRole.Admin },
        };

        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.Users.AddRange(usersToAdd);
            await db.SaveChangesAsync();
        }

        var response = await _admin.GetAsync($"{UsersEndpoint}?page=1&pageSize=20");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(1, body.GetProperty("page").GetInt32());
        Assert.Equal(20, body.GetProperty("pageSize").GetInt32());
        Assert.True(body.GetProperty("totalCount").GetInt32() >= 7); // 4 seeded + 3 added

        var items = body.GetProperty("items").EnumerateArray().ToList();
        Assert.NotEmpty(items);

        // Every user has their id, display name, email, role, and lock status
        Assert.All(items, item =>
        {
            Assert.True(item.GetProperty("id").GetInt32() > 0);
            Assert.False(string.IsNullOrWhiteSpace(item.GetProperty("displayName").GetString()));
            Assert.Contains("@", item.GetProperty("email").GetString());
            Assert.Contains(item.GetProperty("role").GetString(), new[] { "User", "Support", "Admin" });
            Assert.True(item.TryGetProperty("isLocked", out _));
        });

        // Verify users are sorted alphabetically by display name
        var names = items.Select(u => u.GetProperty("displayName").GetString()!).ToList();
        Assert.Equal(names.OrderBy(n => n).ToList(), names);
    }

    [Fact]
    public async Task OpenUserDirectory_Pagination_PagesThroughAllUsersWithoutDuplicates()
    {
        var pageSize = 2;
        var page = 1;
        var collectedUsers = new List<(int Id, string DisplayName, string Email)>();
        int totalCount;

        do
        {
            var response = await _admin.GetAsync($"{UsersEndpoint}?page={page}&pageSize={pageSize}");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);

            var body = await response.Content.ReadFromJsonAsync<JsonElement>();
            totalCount = body.GetProperty("totalCount").GetInt32();
            var items = body.GetProperty("items").EnumerateArray().ToList();

            Assert.True(items.Count <= pageSize);

            foreach (var item in items)
            {
                collectedUsers.Add((
                    item.GetProperty("id").GetInt32(),
                    item.GetProperty("displayName").GetString()!,
                    item.GetProperty("email").GetString()!));
            }

            page++;
        } while (collectedUsers.Count < totalCount && page <= 50);

        // All users were retrieved
        Assert.Equal(totalCount, collectedUsers.Count);

        // No duplicates across pages
        var uniqueIds = collectedUsers.Select(u => u.Id).ToHashSet();
        Assert.Equal(collectedUsers.Count, uniqueIds.Count);
    }

    [Fact]
    public async Task OpenUserDirectory_WithoutSigningIn_Returns401()
    {
        var unauthenticatedClient = factory.CreateClient();

        var response = await unauthenticatedClient.GetAsync(UsersEndpoint);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("alex@example.com")] // Regular User
    [InlineData("sam@example.com")]  // Support Staff (no ViewUsers permission)
    public async Task OpenUserDirectory_WithoutAdminPermission_Returns403(string callerEmail)
    {
        var callerId = factory.UserIdByEmail(callerEmail);
        var nonAdminClient = factory.CreateClientAs(callerId);

        var response = await nonAdminClient.GetAsync(UsersEndpoint);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData(0, 20)]
    [InlineData(1, 0)]
    [InlineData(1, 101)]
    public async Task OpenUserDirectory_InvalidPagingParameters_Returns400(int page, int pageSize)
    {
        var response = await _admin.GetAsync($"{UsersEndpoint}?page={page}&pageSize={pageSize}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
