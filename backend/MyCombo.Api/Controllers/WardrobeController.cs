using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;
using MyCombo.Api.Models;
using MyCombo.Api.Services;

namespace MyCombo.Api.Controllers;

[ApiController]
[Route("api/wardrobe")]
public class WardrobeController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IBlobStorageService _blobStorageService;

    public WardrobeController(AppDbContext context, IBlobStorageService blobStorageService)
    {
        _context = context;
        _blobStorageService = blobStorageService;
    }

    [HttpGet]
    public async Task<IActionResult> GetItems([FromQuery] int? userId, CancellationToken ct = default)
    {
        var query = _context.ClothingItems.AsNoTracking();
        if (userId.HasValue)
        {
            query = query.Where(i => i.UserId == userId.Value);
        }

        var items = await query
            .OrderByDescending(i => i.CreatedAt)
            .ThenByDescending(i => i.Id)
            .Select(i => new
            {
                i.Id,
                i.UserId,
                i.Name,
                i.PhotoUrl,
                Category = i.Category.ToString(),
                i.Colour,
                i.Pattern,
                Fit = i.Fit.HasValue ? i.Fit.Value.ToString() : null,
                Formality = i.Formality.HasValue ? i.Formality.Value.ToString() : null,
                i.CreatedAt
            })
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id, CancellationToken ct = default)
    {
        var item = await _context.ClothingItems.AsNoTracking().FirstOrDefaultAsync(i => i.Id == id, ct);
        if (item == null)
            return NotFound(new { message = "Item not found" });

        return Ok(new
        {
            item.Id,
            item.UserId,
            item.Name,
            item.PhotoUrl,
            Category = item.Category.ToString(),
            item.Colour,
            item.Pattern,
            Fit = item.Fit.HasValue ? item.Fit.Value.ToString() : null,
            Formality = item.Formality.HasValue ? item.Formality.Value.ToString() : null,
            item.CreatedAt
        });
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] CreateWardrobeItemDto request)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        if (!Enum.IsDefined(request.Category!.Value))
            return BadRequest(new { message = "Invalid category" });

        if (request.Fit.HasValue &&
            !Enum.IsDefined(request.Fit.Value))
            return BadRequest(new { message = "Invalid fit" });

        if (request.Formality.HasValue &&
            !Enum.IsDefined(request.Formality.Value))
            return BadRequest(new { message = "Invalid formality" });

        var userExists = await _context.Users
            .AnyAsync(u => u.Id == request.UserId!.Value);

        if (!userExists)
            return BadRequest(new { message = "User not found" });

        var item = new ClothingItem
        {
            UserId = request.UserId!.Value,
            Name = request.Name,
            PhotoUrl = request.PhotoUrl,
            Category = request.Category.Value,
            Colour = request.Colour,
            Pattern = request.Pattern,
            Fit = request.Fit,
            Formality = request.Formality
        };

        _context.ClothingItems.Add(item);
        await _context.SaveChangesAsync();

        return StatusCode(StatusCodes.Status201Created, new
        {
            message = "Item saved successfully",
            item.Id,
            item.UserId,
            item.Category,
            item.Colour,
            item.Pattern,
            item.Fit,
            item.Formality
        });
    }

    /// <summary>US18 TSK02 – Delete clothing item and its photo.</summary>
    [HttpDelete("{id:int}")]
    [HttpDelete("/api/users/{userId:int}/wardrobe/{id:int}")]
    public async Task<IActionResult> Delete(int id, int? userId = null, CancellationToken cancellationToken = default)
    {
        var item = await _context.ClothingItems
            .FirstOrDefaultAsync(i => i.Id == id && (!userId.HasValue || i.UserId == userId.Value), cancellationToken);

        if (item == null)
        {
            return NotFound(new { message = "Item not found" });
        }

        // Delete photo from Blob Storage if present
        if (!string.IsNullOrWhiteSpace(item.PhotoUrl))
        {
            await _blobStorageService.DeleteAsync(item.PhotoUrl, cancellationToken);
        }

        // Explicitly clean up related outfit items and wear logs (cascading delete)
        var outfitItems = _context.OutfitItems.Where(oi => oi.ClothingItemId == id);
        _context.OutfitItems.RemoveRange(outfitItems);

        var wearLogs = _context.WearLog.Where(w => w.ClothingItemId == id);
        _context.WearLog.RemoveRange(wearLogs);

        _context.ClothingItems.Remove(item);
        await _context.SaveChangesAsync(cancellationToken);

        return Ok(new { message = "Item and its photo deleted successfully", id = item.Id });
    }
}