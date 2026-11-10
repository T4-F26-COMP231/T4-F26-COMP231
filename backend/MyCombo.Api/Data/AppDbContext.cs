using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Models;

namespace MyCombo.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(user =>
        {
            user.Property(u => u.DisplayName).HasMaxLength(100);
            user.Property(u => u.Email).HasMaxLength(256);
            user.HasIndex(u => u.Email).IsUnique();

            // Store the role as text ("User", "Support", "Admin") so the column is readable in SQL.
            user.Property(u => u.Role)
                .HasConversion<string>()
                .HasMaxLength(20);
        });
    }
}
