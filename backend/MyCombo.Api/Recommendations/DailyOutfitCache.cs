using System.Text.Json;
using Microsoft.Extensions.Caching.Distributed;

namespace MyCombo.Api.Recommendations;

/// <summary>
/// Remembers each user's daily outfit for the day (US02), so the dashboard shows the same
/// outfit every time it opens that day. Uses Azure Cache for Redis when
/// ConnectionStrings:Redis is set, and an in-memory cache otherwise (see Program.cs).
/// Only item ids are stored; the items are read from the database each time.
/// </summary>
public class DailyOutfitCache(IDistributedCache cache)
{
    public static string Key(int userId, DateOnly date) => $"daily-outfit:{userId}:{date:yyyy-MM-dd}";

    public async Task<IReadOnlyList<int>?> GetAsync(int userId, DateOnly date, CancellationToken ct = default)
    {
        var json = await cache.GetStringAsync(Key(userId, date), ct);
        return json is null ? null : JsonSerializer.Deserialize<List<int>>(json);
    }

    public Task SetAsync(int userId, DateOnly date, IEnumerable<int> itemIds, CancellationToken ct = default) =>
        cache.SetStringAsync(
            Key(userId, date),
            JsonSerializer.Serialize(itemIds),
            // The date is the user's local date, which can be up to a day ahead of or behind UTC,
            // so keep the entry until that date has ended everywhere.
            new DistributedCacheEntryOptions
            {
                AbsoluteExpiration = new DateTimeOffset(date.AddDays(2).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero),
            },
            ct);

    /// <summary>Clears the day's outfit, e.g. when the user asks for a new one (US41).</summary>
    public Task RemoveAsync(int userId, DateOnly date, CancellationToken ct = default) =>
        cache.RemoveAsync(Key(userId, date), ct);
}
