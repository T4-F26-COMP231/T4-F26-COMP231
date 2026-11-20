using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Data;
using MyCombo.Api.Models;

namespace MyCombo.Api.Tests;

// US79 – As a User Admin, I want to be able to view a user's profile.
//
// Acceptance test (Test 1): Click on a username in the directory.
// Expected outcome: Detailed profile information loads on screen.
// Note: Read-only profile inspection.
//
// Clicking a name in the directory makes the app load GET /api/admin/users/{id} with the id
// from that directory row. These tests make the same requests as the User Admin.
public class US79AcceptanceTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    private readonly HttpClient _admin = factory.CreateAdminClient();

    [Fact]
    public async Task ClickAUsernameInTheDirectory_DetailedProfileInformationLoads()
    {
        // A user with a wardrobe, a saved outfit, preferred styles and support tickets.
        var email = $"riley-{Guid.NewGuid():N}@example.com";
        var createdAt = new DateTime(2026, 10, 5, 8, 0, 0, DateTimeKind.Utc);
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = new User
            {
                DisplayName = "Riley Chen",
                Email = email,
                CreatedAt = createdAt,
                PreferredStyles = [new() { Style = ItemStyle.Classic }, new() { Style = ItemStyle.SmartCasual }],
            };
            var shirt = new ClothingItem { User = user, Name = "Shirt", Category = ItemCategory.Top };
            var jeans = new ClothingItem { User = user, Name = "Jeans", Category = ItemCategory.Bottom };
            db.Users.Add(user);
            db.ClothingItems.AddRange(shirt, jeans,
                new ClothingItem { User = user, Name = "Boots", Category = ItemCategory.Footwear },
                new ClothingItem { User = user, Name = "Belt", Category = ItemCategory.Accessory });
            db.Outfits.Add(new Outfit
            {
                User = user,
                Name = "Weekend",
                Items = [new OutfitItem { ClothingItem = shirt }, new OutfitItem { ClothingItem = jeans }],
            });
            db.SupportTickets.AddRange(
                new SupportTicket { User = user, Description = "Photo upload fails" },
                new SupportTicket { User = user, Description = "Fixed problem", Status = TicketStatus.Closed });
            await db.SaveChangesAsync();
        }

        // Open the directory and click the user's name.
        var row = (await ReadWholeDirectoryAsync()).Single(u => u.GetProperty("email").GetString() == email);
        var response = await _admin.GetAsync($"/api/admin/users/{row.GetProperty("id").GetInt32()}");

        // The detailed profile loads for the user that was clicked.
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var profile = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(row.GetProperty("id").GetInt32(), profile.GetProperty("id").GetInt32());
        Assert.Equal("Riley Chen", profile.GetProperty("displayName").GetString());
        Assert.Equal(email, profile.GetProperty("email").GetString());
        Assert.Equal("User", profile.GetProperty("role").GetString());
        Assert.Equal(createdAt, profile.GetProperty("memberSince").GetDateTime().ToUniversalTime());
        Assert.Equal(["SmartCasual", "Classic"], Strings(profile, "preferredStyles"));
        Assert.Empty(Strings(profile, "permissions"));
        Assert.Equal(4, profile.GetProperty("totalItems").GetInt32());
        Assert.Equal(1, profile.GetProperty("savedOutfits").GetInt32());
        Assert.Equal(1, profile.GetProperty("openTickets").GetInt32());
        Assert.Equal(2, profile.GetProperty("totalTickets").GetInt32());
    }

    [Fact]
    public async Task ClickAnyUsernameInTheDirectory_TheirProfileLoadsWithTheSameDetails()
    {
        var directory = await ReadWholeDirectoryAsync();
        Assert.NotEmpty(directory);

        foreach (var row in directory)
        {
            var response = await _admin.GetAsync($"/api/admin/users/{row.GetProperty("id").GetInt32()}");

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var profile = await response.Content.ReadFromJsonAsync<JsonElement>();
            foreach (var field in new[] { "displayName", "email", "role" })
            {
                Assert.Equal(row.GetProperty(field).GetString(), profile.GetProperty(field).GetString());
            }
        }

        // Staff profiles show what the account can do.
        var sam = directory.Single(u => u.GetProperty("email").GetString() == "sam@example.com");
        var samProfile = await _admin.GetFromJsonAsync<JsonElement>($"/api/admin/users/{sam.GetProperty("id").GetInt32()}");
        Assert.Equal(["ViewTickets", "ReplyToTickets"], Strings(samProfile, "permissions"));
    }

    [Fact]
    public async Task ViewingAProfile_IsReadOnly()
    {
        var alexId = factory.UserIdByEmail("alex@example.com");
        var before = await _admin.GetStringAsync($"/api/admin/users/{alexId}");

        // The profile cannot be changed through this address.
        var put = await _admin.PutAsJsonAsync($"/api/admin/users/{alexId}", new { displayName = "Changed" });
        var delete = await _admin.DeleteAsync($"/api/admin/users/{alexId}");

        Assert.Equal(HttpStatusCode.MethodNotAllowed, put.StatusCode);
        Assert.Equal(HttpStatusCode.MethodNotAllowed, delete.StatusCode);
        Assert.Equal(before, await _admin.GetStringAsync($"/api/admin/users/{alexId}"));
    }

    [Fact]
    public async Task AUserWithoutAccessToTheDirectory_CannotOpenAProfile()
    {
        var alex = factory.CreateClientAs(factory.UserIdByEmail("alex@example.com"));

        var response = await alex.GetAsync($"/api/admin/users/{factory.UserIdByEmail("chris@example.com")}");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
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

    private static List<string> Strings(JsonElement profile, string property) =>
        profile.GetProperty(property).EnumerateArray().Select(e => e.GetString()!).ToList();
}
