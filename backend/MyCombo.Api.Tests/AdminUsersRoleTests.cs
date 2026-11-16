using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace MyCombo.Api.Tests;

// US70 – As a User Admin, I want to see each user's role in the user directory
// so that I know who has staff access.
public class AdminUsersRoleTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    private static readonly string[] ValidRoles = ["User", "Support", "Admin"];

    private readonly HttpClient _client = factory.CreateAdminClient();

    [Fact]
    public async Task UserDirectory_ReturnsRoleForEveryUser()
    {
        var response = await _client.GetAsync("/api/admin/users");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items").EnumerateArray().ToList();

        Assert.NotEmpty(items);
        Assert.All(items, user =>
        {
            Assert.True(user.TryGetProperty("role", out var role), "Each user must include a role.");
            Assert.Equal(JsonValueKind.String, role.ValueKind);
            Assert.Contains(role.GetString(), ValidRoles);
        });
    }

    [Fact]
    public async Task UserDirectory_ShowsWhoHasStaffAccess()
    {
        var body = await _client.GetFromJsonAsync<JsonElement>("/api/admin/users");

        var roleByEmail = body.GetProperty("items").EnumerateArray()
            .ToDictionary(u => u.GetProperty("email").GetString()!, u => u.GetProperty("role").GetString());

        Assert.Equal("User", roleByEmail["alex@example.com"]);
        Assert.Equal("Support", roleByEmail["sam@example.com"]);
        Assert.Equal("Admin", roleByEmail["jordan@example.com"]);
    }

    [Theory]
    [InlineData(0, 20)]
    [InlineData(1, 0)]
    [InlineData(1, 101)]
    public async Task UserDirectory_RejectsInvalidPaging(int page, int pageSize)
    {
        var response = await _client.GetAsync($"/api/admin/users?page={page}&pageSize={pageSize}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
