using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace MyCombo.Api.Tests;

/// <summary>
/// Starts the API with its own in-memory database (seeded with the sample users),
/// so tests that add data do not affect other test classes running in parallel.
/// </summary>
public class IsolatedApiFactory : WebApplicationFactory<Program>
{
    private readonly string _databaseName = $"MyComboTest-{Guid.NewGuid():N}";

    protected override void ConfigureWebHost(IWebHostBuilder builder) =>
        builder.UseSetting("InMemoryDatabaseName", _databaseName);
}
