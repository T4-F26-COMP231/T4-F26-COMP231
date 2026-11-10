using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

/// <summary>One row of the admin user directory. Role is sent as text, e.g. "Admin" (US70).</summary>
public record UserListItemDto(int Id, string DisplayName, string Email, UserRole Role);

public record PagedResult<T>(IReadOnlyList<T> Items, int TotalCount, int Page, int PageSize);
