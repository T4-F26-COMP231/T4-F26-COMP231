using System.ComponentModel.DataAnnotations;
using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

/// <summary>
/// US17 – the edited tags of an existing wardrobe item (PUT /api/wardrobe/{id}).
/// Same tags as creating an item. Name and PhotoUrl are kept when they are not sent.
/// </summary>
public class UpdateWardrobeItemDto
{
    public string? Name { get; set; }

    public string? PhotoUrl { get; set; }

    [Required]
    public ItemCategory? Category { get; set; }

    public string? Colour { get; set; }

    public string? Pattern { get; set; }

    public ItemFit? Fit { get; set; }

    [Required]
    public ItemFormality? Formality { get; set; }

    public bool IsWaterproof { get; set; }
}
