using System.ComponentModel.DataAnnotations;
using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

public class CreateWardrobeItemDto
{
    [Required]
    public int? UserId { get; set; }

    public string? Name { get; set; }

    public string? PhotoUrl { get; set; }

    [Required]
    public ItemCategory? Category { get; set; }

    public string? Colour { get; set; }

    public string? Pattern { get; set; }

    public ItemFit? Fit { get; set; }

    public ItemFormality? Formality { get; set; }

    public bool IsWaterproof { get; set; }
}