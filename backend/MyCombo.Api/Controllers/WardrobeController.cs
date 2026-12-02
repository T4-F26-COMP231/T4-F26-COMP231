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
    private static readonly string[] AllowedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".heic"];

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
                i.IsWaterproof,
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
            item.IsWaterproof,
            item.CreatedAt
        });
    }

    /// <summary>
    /// Uploads an item photo to Azure Blob Storage (US10, US11).
    /// </summary>
    [HttpPost("photo")]
    public async Task<IActionResult> UploadPhoto(IFormFile? file)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(new { message = "No photo file provided." });
        }

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!string.IsNullOrEmpty(extension) && !AllowedExtensions.Contains(extension))
        {
            return BadRequest(new { message = "Invalid file type. Allowed formats: .jpg, .jpeg, .png, .webp, .heic" });
        }

        using var stream = file.OpenReadStream();
        var photoUrl = await _blobStorageService.UploadAsync(
            stream,
            file.FileName,
            file.ContentType ?? "image/jpeg",
            HttpContext.RequestAborted);

        return Ok(new
        {
            message = "Photo uploaded successfully",
            photoUrl = ToAbsolutePhotoUrl(photoUrl)
        });
    }

    /// <summary>
    /// Serves locally stored item photos when Azure Blob Storage is not configured.
    /// </summary>
    [HttpGet("photo/clothing-items/{blobName}")]
    public async Task<IActionResult> GetLocalPhoto(string blobName, CancellationToken cancellationToken = default)
    {
        var stored = await _blobStorageService.GetLocalAsync(blobName, cancellationToken);
        if (stored is null)
        {
            return NotFound();
        }

        return File(stored.Value.Content, stored.Value.ContentType);
    }

    /// <summary>
    /// Uploads a base64-encoded item photo to Azure Blob Storage (US10, US11).
    /// </summary>
    [HttpPost("photo/base64")]
    public async Task<IActionResult> UploadPhotoBase64([FromBody] UploadPhotoBase64Dto request)
    {
        if (string.IsNullOrWhiteSpace(request?.Base64Data))
        {
            return BadRequest(new { message = "No base64 photo data provided." });
        }

        var base64 = request.Base64Data;
        var commaIndex = base64.IndexOf(',');
        if (commaIndex >= 0)
        {
            base64 = base64[(commaIndex + 1)..];
        }

        byte[] bytes;
        try
        {
            bytes = Convert.FromBase64String(base64);
        }
        catch (FormatException)
        {
            return BadRequest(new { message = "Invalid base64 data." });
        }

        using var stream = new MemoryStream(bytes);
        var fileName = request.FileName ?? "clothing-item.jpg";
        var contentType = request.ContentType ?? "image/jpeg";

        var photoUrl = await _blobStorageService.UploadAsync(
            stream,
            fileName,
            contentType,
            HttpContext.RequestAborted);

        return Ok(new
        {
            message = "Photo uploaded successfully",
            photoUrl = ToAbsolutePhotoUrl(photoUrl)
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

        if (!ItemColours.IsValid(request.Colour))
            return BadRequest(new { message = "Invalid colour" });

        if (request.Fit.HasValue &&
            !Enum.IsDefined(request.Fit.Value))
            return BadRequest(new { message = "Invalid fit" });

        if (!request.Formality.HasValue ||
            !Enum.IsDefined(request.Formality.Value))
            return BadRequest(new { message = "Invalid formality" });

        if (!request.UserId.HasValue)
            return BadRequest(new { message = "UserId is required" });

        var userId = request.UserId.Value;
        var userExists = await _context.Users
            .AnyAsync(u => u.Id == userId);

        if (!userExists)
            return BadRequest(new { message = "User not found" });

        var item = new ClothingItem
        {
            UserId = userId,
            Name = request.Name,
            PhotoUrl = request.PhotoUrl,
            Category = request.Category.Value,
            Colour = request.Colour,
            Pattern = request.Pattern,
            Fit = request.Fit,
            Formality = request.Formality,
            IsWaterproof = request.IsWaterproof
        };

        _context.ClothingItems.Add(item);
        await _context.SaveChangesAsync();

        return StatusCode(StatusCodes.Status201Created, new
        {
            message = "Item saved successfully",
            item.Id,
            item.UserId,
            item.Name,
            item.PhotoUrl,
            item.Category,
            item.Colour,
            item.Pattern,
            item.Fit,
            item.Formality,
            item.IsWaterproof
        });
    }

    /// <summary>
    /// US17 TSK03 – Save the edited tags of an existing item. Updates the item in place (no new item),
    /// so the wardrobe and the next generated outfit use the new tags. A new photo replaces the old
    /// one, which is deleted from Blob Storage.
    /// </summary>
    [HttpPut("{id:int}")]
    [HttpPut("/api/users/{userId:int}/wardrobe/{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] UpdateWardrobeItemDto request,
        int? userId = null,
        CancellationToken cancellationToken = default)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        if (!Enum.IsDefined(request.Category!.Value))
            return BadRequest(new { message = "Invalid category" });

        if (!ItemColours.IsValid(request.Colour))
            return BadRequest(new { message = "Invalid colour" });

        if (request.Fit.HasValue &&
            !Enum.IsDefined(request.Fit.Value))
            return BadRequest(new { message = "Invalid fit" });

        if (!Enum.IsDefined(request.Formality!.Value))
            return BadRequest(new { message = "Invalid formality" });

        var item = await _context.ClothingItems
            .FirstOrDefaultAsync(i => i.Id == id && (!userId.HasValue || i.UserId == userId.Value), cancellationToken);

        if (item == null)
        {
            return NotFound(new { message = "Item not found" });
        }

        var oldPhotoUrl = item.PhotoUrl;

        item.Category = request.Category.Value;
        item.Colour = request.Colour;
        item.Pattern = request.Pattern;
        item.Fit = request.Fit;
        item.Formality = request.Formality;
        item.IsWaterproof = request.IsWaterproof;
        if (!string.IsNullOrWhiteSpace(request.Name))
        {
            item.Name = request.Name;
        }
        if (!string.IsNullOrWhiteSpace(request.PhotoUrl))
        {
            item.PhotoUrl = request.PhotoUrl;
        }

        await _context.SaveChangesAsync(cancellationToken);

        // The old photo is no longer used once a new one replaces it.
        if (!string.IsNullOrWhiteSpace(oldPhotoUrl) && oldPhotoUrl != item.PhotoUrl)
        {
            await _blobStorageService.DeleteAsync(oldPhotoUrl, cancellationToken);
        }

        return Ok(new
        {
            message = "Item updated successfully",
            item.Id,
            item.UserId,
            item.Name,
            item.PhotoUrl,
            item.Category,
            item.Colour,
            item.Pattern,
            item.Fit,
            item.Formality,
            item.IsWaterproof
        });
    }

    private string ToAbsolutePhotoUrl(string photoUrl)
    {
        if (photoUrl.StartsWith("/", StringComparison.Ordinal))
        {
            return $"{Request.Scheme}://{Request.Host}{photoUrl}";
        }

        return photoUrl;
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
