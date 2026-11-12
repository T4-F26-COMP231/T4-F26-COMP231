using MyCombo.Api.Models;

namespace MyCombo.Api.Dtos;

/// <summary>
/// A user's preferred styles (US07), sent as text, e.g. { "styles": ["SmartCasual", "Classic"] }.
/// An empty list clears the preference.
/// </summary>
public record PreferredStylesDto(IReadOnlyList<ItemStyle> Styles);
