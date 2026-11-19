using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US79 – TSK02: the API endpoint that returns one user's profile.
public class UserProfileApiTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    [Fact]
    public async Task Profile_ShowsAccountDetailsStylesAndActivity()
    {
        var createdAt = new DateTime(2026, 9, 14, 10, 30, 0, DateTimeKind.Utc);
        int userId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = new User
            {
                DisplayName = "Riley Chen",
                Email = $"riley-{Guid.NewGuid():N}@example.com",
                CreatedAt = createdAt,
                // Saved out of order: the profile lists them in a fixed order.
                PreferredStyles = [new() { Style = ItemStyle.Minimal }, new() { Style = ItemStyle.SmartCasual }],
            };
            var other = new User { DisplayName = "Other", Email = $"other-{Guid.NewGuid():N}@example.com" };
            db.Users.AddRange(user, other);

            var shirt = new ClothingItem { User = user, Name = "Shirt", Category = ItemCategory.Top };
            var jeans = new ClothingItem { User = user, Name = "Jeans", Category = ItemCategory.Bottom };
            db.ClothingItems.AddRange(shirt, jeans,
                new ClothingItem { User = user, Name = "Boots", Category = ItemCategory.Footwear },
                new ClothingItem { User = other, Name = "Not mine", Category = ItemCategory.Top });
            db.Outfits.Add(new Outfit
            {
                User = user,
                Name = "Weekend",
                Items = [new OutfitItem { ClothingItem = shirt }, new OutfitItem { ClothingItem = jeans }],
            });
            db.SupportTickets.AddRange(
                new SupportTicket { User = user, Description = "Photo upload fails" },
                new SupportTicket { User = user, Description = "Old problem", Status = TicketStatus.Closed },
                new SupportTicket { User = other, Description = "Not mine" });
            await db.SaveChangesAsync();
            userId = user.Id;
        }

        var response = await factory.CreateAdminClient().GetAsync($"/api/admin/users/{userId}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var profile = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(userId, profile.GetProperty("id").GetInt32());
        Assert.Equal("Riley Chen", profile.GetProperty("displayName").GetString());
        Assert.StartsWith("riley-", profile.GetProperty("email").GetString());
        Assert.Equal("User", profile.GetProperty("role").GetString());
        Assert.Equal(createdAt, profile.GetProperty("memberSince").GetDateTime().ToUniversalTime());
        Assert.Empty(Strings(profile, "permissions"));
        Assert.Equal(["SmartCasual", "Minimal"], Strings(profile, "preferredStyles"));
        Assert.Equal(3, profile.GetProperty("totalItems").GetInt32());
        Assert.Equal(1, profile.GetProperty("savedOutfits").GetInt32());
        Assert.Equal(1, profile.GetProperty("openTickets").GetInt32());
        Assert.Equal(2, profile.GetProperty("totalTickets").GetInt32());
    }

    [Fact]
    public async Task Profile_OfAStaffUser_ListsTheirRoleAndPermissions()
    {
        var samId = factory.UserIdByEmail("sam@example.com");

        var profile = await factory.CreateAdminClient().GetFromJsonAsync<JsonElement>($"/api/admin/users/{samId}");

        Assert.Equal("Sam Lee", profile.GetProperty("displayName").GetString());
        Assert.Equal("Support", profile.GetProperty("role").GetString());
        Assert.Equal(["ViewTickets", "ReplyToTickets"], Strings(profile, "permissions"));
    }

    [Fact]
    public async Task Profile_OfUnknownUser_Returns404()
    {
        var response = await factory.CreateAdminClient().GetAsync("/api/admin/users/999999");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Profile_WithoutSigningIn_Returns401()
    {
        var response = await factory.CreateClient().GetAsync("/api/admin/users/1");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("alex@example.com")] // Regular User
    [InlineData("sam@example.com")]  // Support: no ViewUsers permission
    public async Task Profile_WithoutTheViewUsersPermission_Returns403(string callerEmail)
    {
        var client = factory.CreateClientAs(factory.UserIdByEmail(callerEmail));

        var response = await client.GetAsync($"/api/admin/users/{factory.UserIdByEmail("chris@example.com")}");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    private static List<string> Strings(JsonElement profile, string property) =>
        profile.GetProperty(property).EnumerateArray().Select(e => e.GetString()!).ToList();
}
