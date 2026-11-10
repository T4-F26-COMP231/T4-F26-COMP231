namespace MyCombo.Api.Models;

/// <summary>
/// One item worn on one date (US43–US45). Wear counts, last-worn dates and
/// usage reports (US52–US56, US61, US63) are calculated from these rows.
/// </summary>
public class WearLogEntry
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    public int ClothingItemId { get; set; }
    public ClothingItem? ClothingItem { get; set; }

    // Set when the item was worn as part of a saved outfit; null for single items (US45).
    public int? OutfitId { get; set; }
    public Outfit? Outfit { get; set; }

    public DateOnly WornOn { get; set; }
}
