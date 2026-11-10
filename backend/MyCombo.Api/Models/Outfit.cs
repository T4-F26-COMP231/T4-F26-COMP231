namespace MyCombo.Api.Models;

/// <summary>A saved outfit (US30–US33, US57, US58).</summary>
public class Outfit
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    // Required when saving (US30).
    public required string Name { get; set; }

    // Optional custom tag, up to 20 characters (US32).
    public string? Tag { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<OutfitItem> Items { get; set; } = [];
}

/// <summary>Links an outfit to the clothing items in it.</summary>
public class OutfitItem
{
    public int OutfitId { get; set; }
    public Outfit? Outfit { get; set; }

    public int ClothingItemId { get; set; }
    public ClothingItem? ClothingItem { get; set; }
}
