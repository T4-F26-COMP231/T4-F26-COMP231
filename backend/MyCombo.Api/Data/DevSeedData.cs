using MyCombo.Api.Models;

namespace MyCombo.Api.Data;

/// <summary>
/// Sample accounts for local development, used only with the in-memory database.
/// </summary>
public static class DevSeedData
{
    public static void Seed(AppDbContext db)
    {
        if (db.Users.Any())
        {
            return;
        }

        db.Users.AddRange(
            new User { DisplayName = "Alex Morgan", Email = "alex@example.com", Role = UserRole.User },
            new User { DisplayName = "Sam Lee", Email = "sam@example.com", Role = UserRole.Support },
            new User { DisplayName = "Jordan Patel", Email = "jordan@example.com", Role = UserRole.Admin },
            new User { DisplayName = "Chris Wong", Email = "chris@example.com", Role = UserRole.User });

        db.SaveChanges();
    }
}
