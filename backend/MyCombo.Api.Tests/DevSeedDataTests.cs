using System.Net.Http.Json;
using System.Text.Json;

namespace MyCombo.Api.Tests;

public class DevSeedDataTests(IsolatedApiFactory factory) : IClassFixture<IsolatedApiFactory>
{
    [Fact]
    public async Task LocalDevelopmentSeed_IncludesAllThirtyFrontendSampleItems()
    {
        using var client = factory.CreateClient();
        var items = await client.GetFromJsonAsync<JsonElement>("/api/wardrobe?userId=1");

        Assert.Equal(38, items.GetArrayLength());
        var names = items.EnumerateArray()
            .Select(item => item.GetProperty("name").GetString())
            .ToHashSet();
        Assert.Contains("White Cotton T-Shirt", names);
        Assert.Contains("Red Baseball Cap", names);
    }
}
