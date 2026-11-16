using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

/// <summary>
/// A user's role and the staff permissions they hold (US82), e.g.
/// { "role": "Support", "permissions": ["ViewTickets"] }.
/// </summary>
public record UserPermissionsDto(UserRole Role, IReadOnlyList<Permission> Permissions);

/// <summary>Response for one user: their id plus role and permissions.</summary>
public record UserPermissionsResponse(int UserId, UserRole Role, IReadOnlyList<Permission> Permissions);

/// <summary>For the permissions panel: the permissions each role can hold (all ticked for a new account).</summary>
public record RolePermissionsDto(UserRole Role, IReadOnlyList<Permission> Permissions);
