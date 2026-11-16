namespace MyCombo.Api.Models;

/// <summary>
/// Staff permissions a User Admin can grant or revoke (US82). Each one unlocks a group
/// of staff stories. Stored as text, e.g. "ViewUsers".
/// </summary>
public enum Permission
{
    ViewUsers,       // US70, US77, US79 – user directory and profiles
    ManageAccounts,  // US71, US72, US80, US81 – lock/unlock, edit details, reset link
    EditPermissions, // US82 – change roles and permissions
    ViewTickets,     // US83, US86, US88 – support ticket queue and details
    ReplyToTickets,  // US85, US87 – reply to and close tickets
}

/// <summary>
/// Which permissions each role can hold. A new staff account gets all of them;
/// a User Admin can then revoke any of them and grant them back (US82).
/// Regular Users have no staff permissions.
/// </summary>
public static class RolePermissions
{
    private static readonly IReadOnlyDictionary<UserRole, IReadOnlyList<Permission>> ByRole =
        new Dictionary<UserRole, IReadOnlyList<Permission>>
        {
            [UserRole.User] = [],
            [UserRole.Support] = [Permission.ViewTickets, Permission.ReplyToTickets],
            [UserRole.Admin] = [Permission.ViewUsers, Permission.ManageAccounts, Permission.EditPermissions],
        };

    /// <summary>Permissions the role can hold, which are also the defaults for a new account with that role.</summary>
    public static IReadOnlyList<Permission> For(UserRole role) =>
        ByRole.TryGetValue(role, out var permissions) ? permissions : [];
}
