namespace MyCombo.Api.Models;

public class User
{
    public int Id { get; set; }

    // US05 – up to 40 characters.
    public required string DisplayName { get; set; }

    public required string Email { get; set; }

    // New accounts are Regular Users; staff roles are granted by a User Admin (US82).
    public UserRole Role { get; set; } = UserRole.User;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // US71 – when a User Admin locked the account; null when it is not locked.
    // A locked account cannot sign in (see DevUserHeaderHandler).
    public DateTime? LockedAt { get; set; }

    public bool IsLocked => LockedAt is not null;

    public List<ClothingItem> Items { get; set; } = [];
    public List<Outfit> Outfits { get; set; } = [];
    public List<SupportTicket> Tickets { get; set; } = [];

    // Styles used to filter outfit suggestions (US07).
    public List<UserPreferredStyle> PreferredStyles { get; set; } = [];

    // Staff permissions, checked on every API request (US82).
    public List<UserPermission> Permissions { get; set; } = [];
}
