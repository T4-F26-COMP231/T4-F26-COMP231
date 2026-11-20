namespace MyCombo.Api.Dtos;

/// <summary>Whether an account is locked (US71) and since when; LockedAt is null when it is not.</summary>
public record AccountLockDto(int UserId, bool IsLocked, DateTime? LockedAt);
