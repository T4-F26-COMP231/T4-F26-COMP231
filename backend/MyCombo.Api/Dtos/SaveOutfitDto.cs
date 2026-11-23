using System.Text.Json;
using System.Text.Json.Serialization;

namespace MyCombo.Api.Dtos;

/// <summary>Request to save an outfit under a chosen name (US30).</summary>
public class SaveOutfitDto
{
    public string? Name { get; set; }

    public string? Tag { get; set; }

    public List<int>? ItemIds { get; set; }

    public List<int>? ClothingItemIds { get; set; }

    /// <summary>Allows passing items as either [1, 2, 3] or [{"id": 1}, {"id": 2}].</summary>
    [JsonPropertyName("items")]
    public JsonElement? RawItems { get; set; }

    public IReadOnlyList<int>? GetResolvedItemIds()
    {
        if (ItemIds is { Count: > 0 }) return ItemIds;
        if (ClothingItemIds is { Count: > 0 }) return ClothingItemIds;

        if (RawItems.HasValue)
        {
            var el = RawItems.Value;
            if (el.ValueKind == JsonValueKind.Array)
            {
                var list = new List<int>();
                foreach (var item in el.EnumerateArray())
                {
                    if (item.ValueKind == JsonValueKind.Number && item.TryGetInt32(out var id))
                    {
                        list.Add(id);
                    }
                    else if (item.ValueKind == JsonValueKind.Object && item.TryGetProperty("id", out var idProp) && idProp.TryGetInt32(out var objId))
                    {
                        list.Add(objId);
                    }
                }
                if (list.Count > 0) return list;
            }
        }

        return null;
    }
}
