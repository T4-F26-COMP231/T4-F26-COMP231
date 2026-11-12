namespace MyCombo.Api.Models;

/// <summary>A clothing item in a user's digital wardrobe (US10–US18).</summary>
public class ClothingItem
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    // Searched by keyword (US65).
    public string? Name { get; set; }

    // Blob Storage URL of the item photo (US10, US11).
    public string? PhotoUrl { get; set; }

    // Required before the item can be saved (US12).
    public ItemCategory Category { get; set; }

    // Chosen from fixed lists in the app (US13, US14).
    public string? Colour { get; set; }
    public string? Pattern { get; set; }

    public ItemFit? Fit { get; set; }                 // US15
    public ItemFormality? Formality { get; set; }     // US16

    // Matched against the user's preferred styles when suggesting outfits (US07, US26).
    public ItemStyle? Style { get; set; }

    // Used by the rain/snow rule (US36).
    public bool IsWaterproof { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public enum ItemCategory { Top, Bottom, Footwear, Accessory }

public enum ItemFit { Slim, Regular, Loose }

public enum ItemFormality { Casual, BusinessCasual, Formal }

// The style chips on the Account screen (US07) and the one-off style choice (US26).
public enum ItemStyle { SmartCasual, Classic, Minimal, Elegant }
