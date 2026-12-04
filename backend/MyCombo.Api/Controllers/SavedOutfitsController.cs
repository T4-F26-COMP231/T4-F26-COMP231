using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;
using MyCombo.Api.Models;
using MyCombo.Api.Recommendations;

namespace MyCombo.Api.Controllers;

/// <summary>US30, US31 – view and save the user's outfits.</summary>
[ApiController]
[Route("api/users/{userId:int}/outfits")]
// TODO: once Microsoft Entra External ID sign-in is configured, take the user from the
// token (e.g. api/me/outfits) instead of the URL.
public class SavedOutfitsController(AppDbContext db, DailyOutfitCache dailyOutfits, TimeProvider clock) : ControllerBase
{
    /// <summary>
    /// Returns every saved outfit of the user, newest first, each with its items
    /// in outfit order (top, bottom, footwear, accessory).
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<SavedOutfitDto>>> GetSavedOutfits(int userId, CancellationToken ct = default)
    {
        if (!await db.Users.AnyAsync(u => u.Id == userId, ct))
        {
            return NotFound();
        }

        var outfits = await db.Outfits.AsNoTracking()
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .ThenByDescending(o => o.Id)
            .Select(o => new
            {
                o.Id,
                o.Name,
                o.Tag,
                o.CreatedAt,
                Items = o.Items.Select(oi => new SavedOutfitItemDto(
                    oi.ClothingItem!.Id,
                    oi.ClothingItem.Name,
                    oi.ClothingItem.Category,
                    oi.ClothingItem.PhotoUrl)).ToList(),
            })
            .ToListAsync(ct);

        // Sort items in memory: Category is stored as text, so SQL would sort it alphabetically.
        return Ok(outfits
            .Select(o => new SavedOutfitDto(
                o.Id,
                o.Name,
                o.Tag,
                o.CreatedAt,
                o.Items.OrderBy(i => i.Category).ThenBy(i => i.Id).ToList()))
            .ToList());
    }

    /// <summary>
    /// Returns a single saved outfit by ID (US30).
    /// </summary>
    [HttpGet("{outfitId:int}")]
    public async Task<ActionResult<SavedOutfitDto>> GetSavedOutfit(int userId, int outfitId, CancellationToken ct = default)
    {
        if (!await db.Users.AnyAsync(u => u.Id == userId, ct))
        {
            return NotFound();
        }

        var outfit = await db.Outfits.AsNoTracking()
            .Where(o => o.UserId == userId && o.Id == outfitId)
            .Select(o => new
            {
                o.Id,
                o.Name,
                o.Tag,
                o.CreatedAt,
                Items = o.Items.Select(oi => new SavedOutfitItemDto(
                    oi.ClothingItem!.Id,
                    oi.ClothingItem.Name,
                    oi.ClothingItem.Category,
                    oi.ClothingItem.PhotoUrl)).ToList(),
            })
            .SingleOrDefaultAsync(ct);

        if (outfit is null)
        {
            return NotFound();
        }

        return Ok(new SavedOutfitDto(
            outfit.Id,
            outfit.Name,
            outfit.Tag,
            outfit.CreatedAt,
            outfit.Items.OrderBy(i => i.Category).ThenBy(i => i.Id).ToList()));
    }

    /// <summary>
    /// Saves an outfit under a name chosen by the user (US30).
    /// </summary>
    [HttpPost]
    public async Task<ActionResult<SavedOutfitDto>> SaveOutfit(
        int userId,
        [FromBody] SaveOutfitDto request,
        CancellationToken ct = default)
    {
        if (!await db.Users.AnyAsync(u => u.Id == userId, ct))
        {
            return NotFound();
        }

        if (string.IsNullOrWhiteSpace(request?.Name))
        {
            return BadRequest("An outfit name is required.");
        }

        if (request.Name.Trim().Length > 100)
        {
            return BadRequest("Outfit name cannot exceed 100 characters.");
        }

        var trimmedName = request.Name.Trim();

        // US30: Disallow duplicate outfit names for the same user
        var nameExists = await db.Outfits.AnyAsync(
            o => o.UserId == userId && o.Name.ToLower() == trimmedName.ToLower(),
            ct);
        if (nameExists)
        {
            return BadRequest("An outfit with this name already exists.");
        }

        if (request.Tag is not null && request.Tag.Trim().Length > 20)
        {
            return BadRequest("Tag cannot exceed 20 characters.");
        }

        var distinctItemIds = request.GetResolvedItemIds()?.Distinct().ToList();
        List<ClothingItem> itemsToSave = [];

        if (distinctItemIds is not null && distinctItemIds.Count > 0)
        {
            var items = await db.ClothingItems
                .Where(i => i.UserId == userId && distinctItemIds.Contains(i.Id))
                .ToListAsync(ct);

            if (items.Count != distinctItemIds.Count)
            {
                return BadRequest("One or more items do not belong to the user's wardrobe.");
            }

            itemsToSave = items;
        }
        else
        {
            // If items are not explicitly specified in the request body,
            // fall back to today's daily outfit for this user.
            var utcToday = DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);
            var cachedIds = await dailyOutfits.GetAsync(userId, utcToday, ct);
            if (cachedIds is not null)
            {
                itemsToSave = await db.ClothingItems
                    .Where(i => i.UserId == userId && cachedIds.Contains(i.Id))
                    .ToListAsync(ct);
            }
            else
            {
                var wardrobe = await db.ClothingItems.AsNoTracking()
                    .Where(i => i.UserId == userId)
                    .ToListAsync(ct);

                if (wardrobe.Count > 0)
                {
                    var preferredStyles = await db.UserPreferredStyles.AsNoTracking()
                        .Where(p => p.UserId == userId)
                        .Select(p => p.Style)
                        .ToListAsync(ct);

                    var lastWorn = await db.WearLog.AsNoTracking()
                        .Where(w => w.UserId == userId)
                        .GroupBy(w => w.ClothingItemId)
                        .Select(g => new { ItemId = g.Key, LastWorn = g.Max(w => w.WornOn) })
                        .ToDictionaryAsync(x => x.ItemId, x => x.LastWorn, ct);

                    var (picked, _) = DailyOutfitPicker.Pick(wardrobe, preferredStyles, lastWorn, userId, utcToday);
                    if (picked.Count > 0)
                    {
                        var pickedIds = picked.Select(p => p.Id).ToList();
                        itemsToSave = wardrobe.Where(i => pickedIds.Contains(i.Id)).ToList();
                    }
                }
            }
        }

        var itemIds = itemsToSave.Select(item => item.Id).Distinct().ToList();

        var outfit = new Outfit
        {
            UserId = userId,
            Name = request.Name.Trim(),
            Tag = string.IsNullOrWhiteSpace(request.Tag) ? null : request.Tag.Trim(),
            CreatedAt = clock.GetUtcNow().UtcDateTime,
            Items = itemIds.Select(id => new OutfitItem
            {
                ClothingItemId = id
            }).ToList()
        };

        db.Outfits.Add(outfit);
        await db.SaveChangesAsync(ct);

        var savedItems = await db.ClothingItems.AsNoTracking()
            .Where(i => itemIds.Contains(i.Id))
            .OrderBy(i => i.Category)
            .ThenBy(i => i.Id)
            .Select(i => new SavedOutfitItemDto(i.Id, i.Name, i.Category, i.PhotoUrl))
            .ToListAsync(ct);

        var responseDto = new SavedOutfitDto(
            outfit.Id,
            outfit.Name,
            outfit.Tag,
            outfit.CreatedAt,
            savedItems);

        return CreatedAtAction(nameof(GetSavedOutfit), new { userId, outfitId = outfit.Id }, responseDto);
    }

    /// <summary>
    /// US58 TSK03 – Deletes a saved outfit. Its items stay in the wardrobe, and wear history
    /// logged with the outfit is kept (without the outfit).
    /// </summary>
    [HttpDelete("{outfitId:int}")]
    public async Task<IActionResult> DeleteOutfit(int userId, int outfitId, CancellationToken ct = default)
    {
        var outfit = await db.Outfits
            .Include(o => o.Items)
            .SingleOrDefaultAsync(o => o.UserId == userId && o.Id == outfitId, ct);

        if (outfit is null)
        {
            return NotFound();
        }

        var wearLog = await db.WearLog.Where(w => w.OutfitId == outfitId).ToListAsync(ct);
        foreach (var entry in wearLog)
        {
            entry.OutfitId = null;
        }

        db.OutfitItems.RemoveRange(outfit.Items);
        db.Outfits.Remove(outfit);
        await db.SaveChangesAsync(ct);

        return NoContent();
    }
}
