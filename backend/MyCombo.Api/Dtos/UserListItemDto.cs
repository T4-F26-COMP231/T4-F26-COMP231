using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

/// <summary>
/// One row of the admin user directory. Role is sent as text, e.g. "Admin" (US70);
/// IsLocked is true for a locked account (US71).
/// </summary>
public record UserListItemDto(int Id, string DisplayName, string Email, UserRole Role, bool IsLocked);

public record PagedResult<T>(IReadOnlyList<T> Items, int TotalCount, int Page, int PageSize);
