using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;

namespace MyCombo.Api.Controllers;

/// <summary>
/// US53 – how many times each item in the wardrobe has been worn.
/// US52 – which items have not been worn in the last 30 days.
/// </summary>
[ApiController]
[Route("api/users/{userId:int}/usage")]
// TODO: once Microsoft Entra External ID sign-in is configured, take the user from the token instead of the URL.
public class UsageController(AppDbContext db, TimeProvider clock) : ControllerBase
{
    private const int NotWornDays = 30;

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

    /// <summary>
    /// The items the user has not worn in the last 30 days: worn longest ago first, then the items never worn.
    /// An item never worn is listed only when it was added more than 30 days ago.
    /// </summary>
    /// <param name="date">The user's local date (yyyy-MM-dd). Defaults to today in UTC.</param>
    [HttpGet("not-worn")]
    public async Task<ActionResult<IReadOnlyList<NotWornItemDto>>> GetNotWorn(int userId, [FromQuery] DateOnly? date, CancellationToken ct)
    {
        // Local dates are at most a day either side of UTC, so anything further is not today.
        var utcToday = DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);
        var today = date ?? utcToday;
        if (Math.Abs(today.DayNumber - utcToday.DayNumber) > 1)
        {
            return BadRequest("The date must be today's date.");
        }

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
            .Select(i => new { i.Id, i.Name, i.Category, i.Colour, i.PhotoUrl, i.CreatedAt })
            .ToListAsync(ct);

        var notWorn = items
            .Select(i =>
            {
                var wear = worn.GetValueOrDefault(i.Id);
                var addedOn = DateOnly.FromDateTime(i.CreatedAt);

                // A worn item counts from its last wear.
                // An item never worn counts from the day it was added.
                var since = wear?.LastWornOn ?? addedOn;

                return new NotWornItemDto(i.Id, i.Name, i.Category, i.Colour, i.PhotoUrl,
                    wear?.Count ?? 0, wear?.LastWornOn, addedOn, today.DayNumber - since.DayNumber);
            })
            .Where(n => n.DaysNotWorn > NotWornDays)
            // Worn items first, longest ago first. Then the items never worn, longest owned first.
            .OrderBy(n => n.LastWornOn is null)
            .ThenByDescending(n => n.DaysNotWorn)
            .ThenBy(n => n.Name, StringComparer.OrdinalIgnoreCase)
            .ThenBy(n => n.ItemId)
            .ToList();

        return Ok(notWorn);
    }

    /// <summary>
    /// Registers a new wear log entry for a clothing item.
    /// US43 - Mark as worn. TSK01: the Mark as worn button. TSK02: marking each item in the outfit as worn,
    /// updating the wear count and last worn date for each item.
    /// </summary>
    [HttpPost("mark-worn/{itemId:int}")]
    public async Task<ActionResult> MarkAsWorn(
        int userId,
        int itemId,
        [FromQuery] DateOnly? wornOn,
        CancellationToken ct)
    {
        var exists = await db.ClothingItems
            .AnyAsync(i =>
                i.Id == itemId &&
                i.UserId == userId, ct);

        if (!exists)
        {
            return NotFound("Item not found.");
        }

        var date = wornOn
            ?? DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);

        db.WearLog.Add(new()
        {
            UserId = userId,
            ClothingItemId = itemId,
            WornOn = date
        });

        await db.SaveChangesAsync(ct);

        return Ok(new
        {
            ItemId = itemId,
            WornOn = date
        });
    }
}
