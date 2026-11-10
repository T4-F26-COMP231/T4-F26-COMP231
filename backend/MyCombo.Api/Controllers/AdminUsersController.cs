using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;

namespace MyCombo.Api.Controllers;

/// <summary>
/// User directory for the User Admin console.
/// US77 – list all app users (paged); US70 – return each user's role.
/// </summary>
[ApiController]
[Route("api/admin/users")]
// TODO: add [Authorize(Roles = "Admin")] once Microsoft Entra External ID sign-in is configured.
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
            .Select(u => new UserListItemDto(u.Id, u.DisplayName, u.Email, u.Role))
            .ToListAsync();

        return Ok(new PagedResult<UserListItemDto>(items, totalCount, page, pageSize));
    }
}
