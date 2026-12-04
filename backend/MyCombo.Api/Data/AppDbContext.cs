using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Models;

namespace MyCombo.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<ClothingItem> ClothingItems => Set<ClothingItem>();
    public DbSet<Outfit> Outfits => Set<Outfit>();
    public DbSet<OutfitItem> OutfitItems => Set<OutfitItem>();
    public DbSet<WearLogEntry> WearLog => Set<WearLogEntry>();
    public DbSet<SupportTicket> SupportTickets => Set<SupportTicket>();
    public DbSet<UserPreferredStyle> UserPreferredStyles => Set<UserPreferredStyle>();
    public DbSet<UserPermission> UserPermissions => Set<UserPermission>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        // Store every enum as text ("Admin", "Footwear", "Closed") so tables are readable in SQL.
        configurationBuilder.Properties<Enum>().HaveConversion<string>().HaveMaxLength(20);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(user =>
        {
            user.Property(u => u.DisplayName).HasMaxLength(40);
            user.Property(u => u.Email).HasMaxLength(256);
            user.HasIndex(u => u.Email).IsUnique();
            user.Ignore(u => u.IsLocked);
        });

        modelBuilder.Entity<ClothingItem>(item =>
        {
            item.Property(i => i.Name).HasMaxLength(100);
            item.Property(i => i.PhotoUrl).HasMaxLength(500);
            item.Property(i => i.Colour).HasMaxLength(30);
            item.Property(i => i.Pattern).HasMaxLength(30);
            item.Property(i => i.IsWaterproof).HasDefaultValue(false);

            // Deleting an account deletes its wardrobe.
            item.HasOne(i => i.User).WithMany(u => u.Items)
                .HasForeignKey(i => i.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            item.HasIndex(i => new { i.UserId, i.Category });
        });

        modelBuilder.Entity<Outfit>(outfit =>
        {
            outfit.Property(o => o.Name).HasMaxLength(100);
            outfit.Property(o => o.Tag).HasMaxLength(20);

            // SQL Server allows only one cascade path to a table. Items already cascade
            // from the user, so outfits must be deleted by the account-deletion code.
            outfit.HasOne(o => o.User).WithMany(u => u.Outfits)
                .HasForeignKey(o => o.UserId)
                .OnDelete(DeleteBehavior.NoAction);

            outfit.HasIndex(o => new { o.UserId, o.Tag });
        });

        modelBuilder.Entity<OutfitItem>(link =>
        {
            link.HasKey(oi => new { oi.OutfitId, oi.ClothingItemId });

            // Deleting an outfit keeps its items in the wardrobe (US58).
            link.HasOne(oi => oi.Outfit).WithMany(o => o.Items)
                .HasForeignKey(oi => oi.OutfitId)
                .OnDelete(DeleteBehavior.Cascade);

            // Deleting an item removes it from saved outfits (US18).
            link.HasOne(oi => oi.ClothingItem).WithMany()
                .HasForeignKey(oi => oi.ClothingItemId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<WearLogEntry>(entry =>
        {
            entry.HasOne(w => w.User).WithMany()
                .HasForeignKey(w => w.UserId)
                .OnDelete(DeleteBehavior.NoAction);

            // History for an item is removed with the item.
            entry.HasOne(w => w.ClothingItem).WithMany()
                .HasForeignKey(w => w.ClothingItemId)
                .OnDelete(DeleteBehavior.Cascade);

            // Deleting a saved outfit keeps the history; the app clears OutfitId first.
            entry.HasOne(w => w.Outfit).WithMany()
                .HasForeignKey(w => w.OutfitId)
                .OnDelete(DeleteBehavior.ClientSetNull);

            entry.HasIndex(w => new { w.UserId, w.WornOn });
        });

        modelBuilder.Entity<SupportTicket>(ticket =>
        {
            ticket.Property(t => t.Description).HasMaxLength(1000);
            ticket.Property(t => t.ScreenName).HasMaxLength(100);
            ticket.Property(t => t.ErrorLogUrl).HasMaxLength(500);
            ticket.Property(t => t.ResolutionNote).HasMaxLength(1000);

            ticket.HasOne(t => t.User).WithMany(u => u.Tickets)
                .HasForeignKey(t => t.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            ticket.HasIndex(t => t.Status);
        });

        modelBuilder.Entity<UserPreferredStyle>(preferred =>
        {
            // Each style is stored once per user.
            preferred.HasKey(p => new { p.UserId, p.Style });

            preferred.HasOne(p => p.User).WithMany(u => u.PreferredStyles)
                .HasForeignKey(p => p.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<UserPermission>(permission =>
        {
            // Each permission is held once per user.
            permission.HasKey(p => new { p.UserId, p.Permission });

            permission.HasOne(p => p.User).WithMany(u => u.Permissions)
                .HasForeignKey(p => p.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
