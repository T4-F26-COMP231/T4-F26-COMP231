using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using MyCombo.Api.Models;

namespace MyCombo.Api.Auth;

public static class PermissionClaims
{
    /// <summary>Claim holding one permission name, e.g. "ViewUsers".</summary>
    public const string Type = "permission";

    public static string PolicyName(Permission permission) => $"Permission:{permission}";

    /// <summary>Adds one authorization policy per permission: signed in and holding that permission.</summary>
    public static AuthorizationBuilder AddPermissionPolicies(this AuthorizationBuilder builder)
    {
        foreach (var permission in Enum.GetValues<Permission>())
        {
            builder.AddPolicy(PolicyName(permission), policy => policy
                .RequireAuthenticatedUser()
                .RequireClaim(Type, permission.ToString()));
        }
        return builder;
    }

    public static int? UserId(this ClaimsPrincipal user) =>
        int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
}

/// <summary>
/// Only callers holding <paramref name="permission"/> can use the endpoint (US82).
/// Not signed in → 401; signed in without the permission → 403.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true)]
public class RequirePermissionAttribute(Permission permission)
    : AuthorizeAttribute(PermissionClaims.PolicyName(permission))
{
    public Permission Permission { get; } = permission;
}
