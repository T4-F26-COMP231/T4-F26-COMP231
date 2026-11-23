using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;
using MyCombo.Api.Models;
using MyCombo.Api.Recommendations;

namespace MyCombo.Api.Controllers;

/// <summary>US02 – data for the Home Dashboard.</summary>
[ApiController]
[Route("api/users/{userId:int}/dashboard")]
// TODO: once Microsoft Entra External ID sign-in is configured, take the user from the
// token (e.g. api/me/dashboard) instead of the URL.
public class DashboardController(AppDbContext db, DailyOutfitCache dailyOutfits, TimeProvider clock) : ControllerBase
{
    /// <summary>
    /// Today's outfit recommendation (TSK03). The first request of the day picks the outfit
    /// and caches it until the day ends, so the dashboard shows the same outfit all day.
    /// </summary>
    /// <param name="date">The user's local date (yyyy-MM-dd). Defaults to today in UTC.</param>
    [HttpGet("daily-outfit")]
    public async Task<ActionResult<DailyOutfitDto>> GetDailyOutfit(int userId, [FromQuery] DateOnly? date, CancellationToken ct)
    {
        // Local dates are at most a day either side of UTC; anything further is not "today".
        var utcToday = DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);
        var day = date ?? utcToday;
        if (Math.Abs(day.DayNumber - utcToday.DayNumber) > 1)
        {
            return BadRequest("The date must be today's date.");
        }

        if (!await db.Users.AnyAsync(u => u.Id == userId, ct))
        {
            return NotFound();
        }

        var wardrobe = await db.ClothingItems.AsNoTracking()
            .Where(i => i.UserId == userId)
            .ToListAsync(ct);

        // Reuse today's outfit while all of its items are still in the wardrobe.
        var cachedIds = await dailyOutfits.GetAsync(userId, day, ct);
        if (cachedIds is not null && cachedIds.All(id => wardrobe.Any(i => i.Id == id)))
        {
            var cached = cachedIds.Select(id => wardrobe.First(i => i.Id == id)).ToList();
            return Ok(ToDto(day, cached, []));
        }

        var preferredStyles = await db.UserPreferredStyles.AsNoTracking()
            .Where(p => p.UserId == userId)
            .Select(p => p.Style)
            .ToListAsync(ct);

        var lastWorn = await db.WearLog.AsNoTracking()
            .Where(w => w.UserId == userId)
            .GroupBy(w => w.ClothingItemId)
            .Select(g => new { ItemId = g.Key, LastWorn = g.Max(w => w.WornOn) })
            .ToDictionaryAsync(x => x.ItemId, x => x.LastWorn, ct);

        var (items, missing) = DailyOutfitPicker.Pick(wardrobe, preferredStyles, lastWorn, userId, day);

        // An incomplete wardrobe is not cached, so the outfit appears as soon as the item is added.
        if (missing.Count == 0)
        {
            await dailyOutfits.SetAsync(userId, day, items.Select(i => i.Id), ct);
        }

        return Ok(ToDto(day, items, missing));
    }

    /// <summary>
    /// Replaces today's outfit recommendation with a new suggestion (US41).
    /// Clears the cached outfit, picks a different combination where alternatives exist,
    /// and caches the new selection for the rest of the day.
    /// </summary>
    [HttpPost("daily-outfit/replace")]
    [HttpPost("daily-outfit")]
    public async Task<ActionResult<DailyOutfitDto>> ReplaceDailyOutfit(int userId, [FromQuery] DateOnly? date, CancellationToken ct)
    {
        var utcToday = DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);
        var day = date ?? utcToday;
        if (Math.Abs(day.DayNumber - utcToday.DayNumber) > 1)
        {
            return BadRequest("The date must be today's date.");
        }

        if (!await db.Users.AnyAsync(u => u.Id == userId, ct))
        {
            return NotFound();
        }

        var wardrobe = await db.ClothingItems.AsNoTracking()
            .Where(i => i.UserId == userId)
            .ToListAsync(ct);

        var currentCached = await dailyOutfits.GetAsync(userId, day, ct);
        await dailyOutfits.RemoveAsync(userId, day, ct);

        var preferredStyles = await db.UserPreferredStyles.AsNoTracking()
            .Where(p => p.UserId == userId)
            .Select(p => p.Style)
            .ToListAsync(ct);

        var lastWorn = await db.WearLog.AsNoTracking()
            .Where(w => w.UserId == userId)
            .GroupBy(w => w.ClothingItemId)
            .Select(g => new { ItemId = g.Key, LastWorn = g.Max(w => w.WornOn) })
            .ToDictionaryAsync(x => x.ItemId, x => x.LastWorn, ct);

        var (items, missing) = DailyOutfitPicker.Pick(wardrobe, preferredStyles, lastWorn, userId, day, excludeItemIds: currentCached);

        if (missing.Count == 0)
        {
            await dailyOutfits.SetAsync(userId, day, items.Select(i => i.Id), ct);
        }

        return Ok(ToDto(day, items, missing));
    }

    private static DailyOutfitDto ToDto(DateOnly date, IEnumerable<ClothingItem> items, IReadOnlyList<ItemCategory> missing) =>
        new(date,
            items.Select(i => new DailyOutfitItemDto(i.Id, i.Name, i.Category, i.Colour, i.PhotoUrl)).ToList(),
            missing);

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
