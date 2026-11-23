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
            photoUrl
        });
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
            photoUrl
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

        if (request.Formality.HasValue &&
            !Enum.IsDefined(request.Formality.Value))
            return BadRequest(new { message = "Invalid formality" });

        if (!request.UserId.HasValue)
            return BadRequest(new { message = "UserId is required" });

        var userExists = await _context.Users
            .AnyAsync(u => u.Id == request.UserId.Value);

        if (!userExists)
            return BadRequest(new { message = "User not found" });

        var item = new ClothingItem
        {
            UserId = request.UserId.Value,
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
            item.PhotoUrl,
            item.Category,
            item.Colour,
            item.Pattern,
            item.Fit,
            item.Formality
        });
    }
}