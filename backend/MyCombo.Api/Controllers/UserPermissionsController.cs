using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Auth;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;
using MyCombo.Api.Models;

namespace MyCombo.Api.Controllers;

/// <summary>
/// US82 – a User Admin reads and changes a user's role and permissions.
/// Changes take effect on the user's next request: permissions are loaded on every request.
/// </summary>
[ApiController]
[Route("api/admin")]
[RequirePermission(Permission.EditPermissions)]
public class UserPermissionsController(AppDbContext db) : ControllerBase
{
    /// <summary>The permissions each role can hold, for the role and permission checkboxes.</summary>
    [HttpGet("permissions")]
    public ActionResult<IReadOnlyList<RolePermissionsDto>> GetRolePermissions() =>
        Ok(Enum.GetValues<UserRole>()
            .Select(role => new RolePermissionsDto(role, RolePermissions.For(role)))
            .ToList());

    [HttpGet("users/{userId:int}/permissions")]
    public async Task<ActionResult<UserPermissionsResponse>> Get(int userId)
    {
        var user = await db.Users.AsNoTracking()
            .Include(u => u.Permissions)
            .SingleOrDefaultAsync(u => u.Id == userId);

        return user is null ? NotFound() : Ok(ToResponse(user));
    }

    /// <summary>
    /// Saves the user's role and permissions. Unticked permissions are revoked.
    /// Permissions must be ones the role can hold.
    /// </summary>
    [HttpPut("users/{userId:int}/permissions")]
    public async Task<ActionResult<UserPermissionsResponse>> Save(int userId, UserPermissionsDto request)
    {
        if (request.Permissions is null)
        {
            return BadRequest("permissions is required. Send an empty list to revoke all permissions.");
        }

        var allowed = RolePermissions.For(request.Role);
        var notAllowed = request.Permissions.Distinct().Where(p => !allowed.Contains(p)).ToList();
        if (notAllowed.Count > 0)
        {
            return BadRequest(
                $"A {request.Role} account cannot hold: {string.Join(", ", notAllowed)}. " +
                $"Allowed: {(allowed.Count == 0 ? "none" : string.Join(", ", allowed))}.");
        }

        // An admin cannot lock themselves out of this screen. Another admin can still change them.
        if (userId == User.UserId() && !request.Permissions.Contains(Permission.EditPermissions))
        {
            return BadRequest("You cannot remove your own EditPermissions permission.");
        }

        var user = await db.Users
            .Include(u => u.Permissions)
            .SingleOrDefaultAsync(u => u.Id == userId);
        if (user is null)
        {
            return NotFound();
        }

        user.Role = request.Role;
        user.Permissions.Clear();
        foreach (var permission in request.Permissions.Distinct())
        {
            user.Permissions.Add(new UserPermission { UserId = userId, Permission = permission });
        }
        await db.SaveChangesAsync();

        return Ok(ToResponse(user));
    }

    private static UserPermissionsResponse ToResponse(User user) =>
        new(user.Id, user.Role, user.Permissions.Select(p => p.Permission).Order().ToList());
}
