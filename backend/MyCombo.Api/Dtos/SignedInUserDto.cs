using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

/// <summary>The signed-in user, returned by GET /api/auth/me.</summary>
public record SignedInUserDto(
    int Id,
    string DisplayName,
    string Email,
    UserRole Role,
    IReadOnlyList<Permission> Permissions);
