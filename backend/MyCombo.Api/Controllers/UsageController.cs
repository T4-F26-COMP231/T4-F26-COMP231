using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;

namespace MyCombo.Api.Controllers;

/// <summary>US53 – how many times each item in the wardrobe has been worn.</summary>
[ApiController]
[Route("api/users/{userId:int}/usage")]
// TODO: once Microsoft Entra External ID sign-in is configured, take the user from the token instead of the URL.
public class UsageController(AppDbContext db) : ControllerBase
{
    /// <summary>
    /// Every item of the user with its wear count and the last date it was worn, from least to most worn.
    /// Items never worn have a count of 0 and come first.
    /// </summary>
    [HttpGet("wear-counts")]
    public async Task<ActionResult<IReadOnlyList<WearCountDto>>> GetWearCounts(int userId, CancellationToken ct)
    {
        if (!await db.Users.AnyAsync(u => u.Id == userId, ct))
        {
            return NotFound();
        }

        // One entry per item that has been worn, with its number of wear log rows and the latest date.
        var worn = await db.WearLog.AsNoTracking()
            .Where(w => w.UserId == userId)
            .GroupBy(w => w.ClothingItemId)
            .Select(g => new { ItemId = g.Key, Count = g.Count(), LastWornOn = g.Max(w => w.WornOn) })
            .ToDictionaryAsync(x => x.ItemId, ct);

        var items = await db.ClothingItems.AsNoTracking()
            .Where(i => i.UserId == userId)
            .Select(i => new { i.Id, i.Name, i.Category, i.Colour, i.PhotoUrl })
            .ToListAsync(ct);

        var counts = items
            .Select(i => worn.TryGetValue(i.Id, out var w)
                ? new WearCountDto(i.Id, i.Name, i.Category, i.Colour, i.PhotoUrl, w.Count, w.LastWornOn)
                : new WearCountDto(i.Id, i.Name, i.Category, i.Colour, i.PhotoUrl, 0, null))
            .OrderBy(c => c.WearCount)
            .ThenBy(c => c.Name, StringComparer.OrdinalIgnoreCase)
            .ThenBy(c => c.ItemId)
            .ToList();

        return Ok(counts);
    }
}
