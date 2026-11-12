using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace MyCombo.Api.Data;

/// <summary>
/// Used only by the `dotnet ef` commands. Migrations need a SQL Server provider,
/// but the app falls back to an in-memory database when no connection string is set.
/// Uses the MYCOMBO_DB environment variable if set, otherwise local SQL Server (LocalDB).
/// </summary>
public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    private const string LocalDb =
        "Server=(localdb)\\MSSQLLocalDB;Database=MyComboDev;Trusted_Connection=True;TrustServerCertificate=True";

    public AppDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("MYCOMBO_DB") ?? LocalDb;

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer(connectionString)
            .Options;

        return new AppDbContext(options);
    }
}
