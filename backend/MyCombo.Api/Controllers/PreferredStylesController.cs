using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;
using MyCombo.Api.Models;

namespace MyCombo.Api.Controllers;

/// <summary>
/// US07 – read and save the styles chosen on the Account screen.
/// The saved styles are passed to PreferredStyleFilter when outfits are suggested.
/// </summary>
[ApiController]
[Route("api/users/{userId:int}/preferred-styles")]
// TODO: once Microsoft Entra External ID sign-in is configured, take the user from the
// token (e.g. api/me/preferred-styles) instead of the URL.
public class PreferredStylesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PreferredStylesDto>> Get(int userId)
    {
        if (!await db.Users.AnyAsync(u => u.Id == userId))
        {
            return NotFound();
        }

        return Ok(new PreferredStylesDto(await LoadStylesAsync(userId)));
    }

    /// <summary>Replaces the user's preferred styles with the ones sent (Save preferences).</summary>
    [HttpPut]
    public async Task<ActionResult<PreferredStylesDto>> Save(int userId, PreferredStylesDto request)
    {
        if (request.Styles is null)
        {
            return BadRequest("styles is required. Send an empty list to clear the preference.");
        }

        var user = await db.Users
            .Include(u => u.PreferredStyles)
            .SingleOrDefaultAsync(u => u.Id == userId);
        if (user is null)
        {
            return NotFound();
        }

        user.PreferredStyles.Clear();
        foreach (var style in request.Styles.Distinct())
        {
            user.PreferredStyles.Add(new UserPreferredStyle { UserId = userId, Style = style });
        }
        await db.SaveChangesAsync();

        return Ok(new PreferredStylesDto(await LoadStylesAsync(userId)));
    }

    private async Task<List<ItemStyle>> LoadStylesAsync(int userId)
    {
        var styles = await db.UserPreferredStyles.AsNoTracking()
            .Where(p => p.UserId == userId)
            .Select(p => p.Style)
            .ToListAsync();

        // Same order as the chips on the Account screen.
        return styles.Order().ToList();
    }
}
