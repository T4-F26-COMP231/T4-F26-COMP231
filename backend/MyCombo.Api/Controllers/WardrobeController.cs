using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Data;
using MyCombo.Api.Dtos;
using MyCombo.Api.Models;

namespace MyCombo.Api.Controllers;

[ApiController]
[Route("api/wardrobe")]
public class WardrobeController : ControllerBase
{
    private readonly AppDbContext _context;

    public WardrobeController(AppDbContext context)
    {
        _context = context;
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

        var userExists = await _context.Users
            .AnyAsync(u => u.Id == request.UserId!.Value);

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
            item.Category,
            item.Colour,
            item.Pattern,
            item.Fit,
            item.Formality
        });
    }
}