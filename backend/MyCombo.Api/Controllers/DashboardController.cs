using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;
using MyCombo.Api.Models;

namespace MyCombo.Api.Controllers;

/// <summary>US02 – data for the Home Dashboard.</summary>
[ApiController]
[Route("api/users/{userId:int}/dashboard")]
// TODO: once Microsoft Entra External ID sign-in is configured, take the user from the
// token (e.g. api/me/dashboard) instead of the URL.
public class DashboardController(AppDbContext db) : ControllerBase
{
    /// <summary>The wardrobe summary and account shortcut (TSK02).</summary>
    [HttpGet("summary")]
    public async Task<ActionResult<DashboardSummaryDto>> GetSummary(int userId)
    {
        var user = await db.Users.AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new { u.DisplayName, u.Email, SavedOutfits = u.Outfits.Count })
            .SingleOrDefaultAsync();
        if (user is null)
        {
            return NotFound();
        }

        var counts = await db.ClothingItems.AsNoTracking()
            .Where(i => i.UserId == userId)
            .GroupBy(i => i.Category)
            .Select(g => new { Category = g.Key, Count = g.Count() })
            .ToDictionaryAsync(c => c.Category, c => c.Count);

        var byCategory = Enum.GetValues<ItemCategory>()
            .Select(c => new CategoryCountDto(c, counts.GetValueOrDefault(c)))
            .ToList();

        return Ok(new DashboardSummaryDto(
            userId,
            user.DisplayName,
            user.Email,
            byCategory.Sum(c => c.Count),
            byCategory,
            user.SavedOutfits));
    }
}
