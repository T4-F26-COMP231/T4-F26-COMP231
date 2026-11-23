using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;

namespace MyCombo.Api.Controllers;

/// <summary>US31 – list the user's saved outfits for the Saved Outfits grid.</summary>
[ApiController]
[Route("api/users/{userId:int}/outfits")]
// TODO: once Microsoft Entra External ID sign-in is configured, take the user from the
// token (e.g. api/me/outfits) instead of the URL.
public class SavedOutfitsController(AppDbContext db) : ControllerBase
{
    /// <summary>
    /// Returns every saved outfit of the user, newest first, each with its items
    /// in outfit order (top, bottom, footwear, accessory).
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<SavedOutfitDto>>> GetSavedOutfits(int userId)
    {
        if (!await db.Users.AnyAsync(u => u.Id == userId))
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
            .ToListAsync();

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
}
