using Microsoft.AspNetCore.Mvc;
using MyCombo.Api.Auth;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;
using MyCombo.Api.Models;

namespace MyCombo.Api.Controllers;

/// <summary>
/// US71 – a User Admin locks an account so it cannot sign in while a problem is investigated.
/// The lock takes effect on the user's next request, which ends their active sessions.
/// </summary>
[ApiController]
[Route("api/admin/users/{userId:int}")]
[RequirePermission(Permission.ManageAccounts)]
public class AccountLockController(AppDbContext db, TimeProvider clock) : ControllerBase
{
    [HttpPost("lock")]
    public async Task<ActionResult<AccountLockDto>> Lock(int userId)
    {
        if (userId == User.UserId())
        {
            return BadRequest("You cannot lock your own account.");
        }

        var user = await db.Users.FindAsync(userId);
        if (user is null)
        {
            return NotFound();
        }
        if (user.IsLocked)
        {
            return Conflict("This account is already locked.");
        }

        user.LockedAt = clock.GetUtcNow().UtcDateTime;
        await db.SaveChangesAsync();

        return Ok(new AccountLockDto(user.Id, user.IsLocked, user.LockedAt));
    }
}
