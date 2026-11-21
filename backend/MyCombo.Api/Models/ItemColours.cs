namespace MyCombo.Api.Models;

/// <summary>
/// The fixed list of colours an item can be tagged with (US13).
/// Keep in step with the app's list in T4-F26-COMP231/src/constants/colours.js.
/// </summary>
public static class ItemColours
{
    public static readonly IReadOnlyList<string> All =
    [
        "White", "Black", "Grey", "Charcoal", "Navy", "Blue", "Light Blue", "Beige", "Tan", "Brown",
        "Olive", "Green", "Burgundy", "Red", "Pink", "Purple", "Yellow", "Orange", "Multicolour",
    ];

    /// <summary>True when the colour is one of the fixed names, written exactly as in the list.</summary>
    public static bool IsValid(string? colour) => colour is not null && All.Contains(colour);
}
