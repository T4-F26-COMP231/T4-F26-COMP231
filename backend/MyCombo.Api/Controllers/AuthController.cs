using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Auth;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;

namespace MyCombo.Api.Controllers;

/// <summary>
/// Sign-in check: the app calls this when it starts to find out who is signed in.
/// A locked account (US71) gets 401 with an "Account locked" message instead.
/// </summary>
[ApiController]
[Route("api/auth")]
[Authorize]
public class AuthController(AppDbContext db) : ControllerBase
{
    [HttpGet("me")]
    public async Task<ActionResult<SignedInUserDto>> Me()
    {
        var userId = User.UserId();
        var me = await db.Users.AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new SignedInUserDto(
                u.Id, u.DisplayName, u.Email, u.Role, u.Permissions.Select(p => p.Permission).ToList()))
            .SingleOrDefaultAsync();

        return me is null ? Unauthorized() : Ok(me with { Permissions = me.Permissions.Order().ToList() });
    }
}
