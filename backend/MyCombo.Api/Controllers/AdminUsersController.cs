using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Auth;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;
using MyCombo.Api.Models;

namespace MyCombo.Api.Controllers;

/// <summary>
/// User directory for the User Admin console.
/// US77 – list all app users (paged); US70 – return each user's role;
/// US79 – view one user's profile.
/// </summary>
[ApiController]
[Route("api/admin/users")]
[RequirePermission(Permission.ViewUsers)]
public class AdminUsersController(AppDbContext db) : ControllerBase
{
    private const int MaxPageSize = 100;

    [HttpGet]
    public async Task<ActionResult<PagedResult<UserListItemDto>>> GetUsers(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        if (page < 1 || pageSize < 1 || pageSize > MaxPageSize)
        {
            return BadRequest($"page must be 1 or more and pageSize must be between 1 and {MaxPageSize}.");
        }

        var query = db.Users.AsNoTracking().OrderBy(u => u.DisplayName).ThenBy(u => u.Id);

        var totalCount = await query.CountAsync();
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new UserListItemDto(u.Id, u.DisplayName, u.Email, u.Role, u.LockedAt != null))
            .ToListAsync();

        return Ok(new PagedResult<UserListItemDto>(items, totalCount, page, pageSize));
    }

    /// <summary>
    /// One user's profile (US79): account details, role and permissions, preferred styles,
    /// and how much they use the app. Read-only.
    /// </summary>
    [HttpGet("{userId:int}")]
    public async Task<ActionResult<UserProfileDto>> GetProfile(int userId)
    {
        var profile = await db.Users.AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new UserProfileDto(
                u.Id,
                u.DisplayName,
                u.Email,
                u.Role,
                u.CreatedAt,
                u.Permissions.Select(p => p.Permission).ToList(),
                u.PreferredStyles.Select(p => p.Style).ToList(),
                u.Items.Count,
                u.Outfits.Count,
                u.Tickets.Count(t => t.Status == TicketStatus.Open),
                u.Tickets.Count,
                u.LockedAt))
            .SingleOrDefaultAsync();
        if (profile is null)
        {
            return NotFound();
        }

        // Listed in a fixed order (the order the enums are declared), not the order they were saved.
        return Ok(profile with
        {
            Permissions = profile.Permissions.Order().ToList(),
            PreferredStyles = profile.PreferredStyles.Order().ToList(),
        });
    }
}
