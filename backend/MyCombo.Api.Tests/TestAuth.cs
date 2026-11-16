using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MyCombo.Api.Auth;
using MyCombo.Api.Data;

namespace MyCombo.Api.Tests;

/// <summary>Helpers for calling the API as a particular user (X-User-Id header, US82).</summary>
public static class TestAuth
{
    /// <summary>The sample User Admin (Jordan Patel), who holds every admin permission.</summary>
    public const string AdminEmail = "jordan@example.com";

    /// <summary>A client whose requests are made as the given user.</summary>
    public static HttpClient CreateClientAs(this WebApplicationFactory<Program> factory, int userId)
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add(DevUserHeaderHandler.HeaderName, userId.ToString());
        return client;
    }

    /// <summary>A client whose requests are made as the sample User Admin.</summary>
    public static HttpClient CreateAdminClient(this WebApplicationFactory<Program> factory) =>
        factory.CreateClientAs(factory.UserIdByEmail(AdminEmail));

    public static int UserIdByEmail(this WebApplicationFactory<Program> factory, string email)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return db.Users.AsNoTracking().Single(u => u.Email == email).Id;
    }
}
