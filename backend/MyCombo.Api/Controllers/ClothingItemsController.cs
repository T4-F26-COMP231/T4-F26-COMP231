using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;
using MyCombo.Api.Models;

namespace MyCombo.Api.Controllers;

[ApiController]
[Route("api/users/{userId:int}/items")]
public class ClothingItemController(AppDbContext db) : ControllerBase
{
    // saves a complete clothing item for the specified user
    [HttpPost]
    public async Task<ActionResult<ClothingItem>> Save(int userId, ClothingItemDto request)
    {
        if (!await db.Users.AnyAsync(user => user.Id == userId))
        {
            return NotFound("User not found");
        }

        // A pattern is required for the item's pattern tag.
        if (string.IsNullOrWhiteSpace(request.Pattern))
        {
            return BadRequest("Pattern is required.");
        }

        // Map client data to the database model.
        var item = new ClothingItem
        {
            UserId = userId,
            Name = request.Name,
            PhotoUrl = request.PhotoUrl,
            Category = request.Category,
            Colour = request.Colour,
            Pattern = request.Pattern.Trim(),
            Fit = request.Fit,
            Formality = request.Formality,
            Style = request.Style,
            IsWaterproof = request.IsWaterproof,
        };

        // Persist the item, including its category, colour, pattern, and fit.
        db.ClothingItems.Add(item);
        await db.SaveChangesAsync();

        // Return the item after it has been saved to the database.
        return Ok(item);

    }

    // Retrieves one saved clothing item for the specified user.
    [HttpGet("{itemId:int}")]
    public async Task<ActionResult<ClothingItem>> Get(
        int userId,
        int itemId)
    {
        // Only return the item if it belongs to the requested user.
        var item = await db.ClothingItems
            .AsNoTracking()
            .SingleOrDefaultAsync(
                clothingItem => clothingItem.UserId == userId &&
                                clothingItem.Id == itemId);

        // Return 404 when the item does not exist for that user.
        return item is null ? NotFound() : Ok(item);
    }
}