using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

/// <summary>
/// One user's profile for the User Admin console (US79). Read-only. Enums are sent as text,
/// e.g. "Admin", "ViewUsers", "Minimal".
/// </summary>
public record UserProfileDto(
    int Id,
    string DisplayName,
    string Email,
    UserRole Role,
    DateTime MemberSince,
    IReadOnlyList<Permission> Permissions,
    IReadOnlyList<ItemStyle> PreferredStyles,
    int TotalItems,
    int SavedOutfits,
    int OpenTickets,
    int TotalTickets);
