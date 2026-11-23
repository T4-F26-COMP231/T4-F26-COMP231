using System.Text.Json.Serialization;
using Azure.Identity;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Auth;
using MyCombo.Api.Data;
using MyCombo.Api.Recommendations;
using MyCombo.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// The Key Vault URI comes from an environement variable
var weatherKeyVaultUri = builder.Configuration["WeatherKeyVaultUri"];

if (!string.IsNullOrWhiteSpace(weatherKeyVaultUri))
{
    //DefaultAzureCredential uses Azure CLI locally and managed identity in Azure
    builder.Configuration.AddAzureKeyVault(
        new Uri(weatherKeyVaultUri),
        new DefaultAzureCredential()
    );
}

// Azure SQL when a connection string is configured; otherwise an in-memory
// database with sample users so the API can be run locally without SQL Server.
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
var useInMemoryDb = string.IsNullOrWhiteSpace(connectionString);

// Tests set their own name so test classes running in parallel do not share data.
var inMemoryDbName = builder.Configuration["InMemoryDatabaseName"] ?? "MyComboDev";

builder.Services.AddDbContext<AppDbContext>(options =>
{
    if (useInMemoryDb)
    {
        options.UseInMemoryDatabase(inMemoryDbName);
    }
    else
    {
        options.UseSqlServer(connectionString);
    }
});

// Daily outfits are cached for the day (US02): Azure Cache for Redis when a Redis connection
// string is configured, otherwise an in-memory cache for local development and tests.
var redisConnection = builder.Configuration.GetConnectionString("Redis");
if (string.IsNullOrWhiteSpace(redisConnection))
{
    builder.Services.AddDistributedMemoryCache();
}
else
{
    builder.Services.AddStackExchangeRedisCache(options =>
    {
        options.Configuration = redisConnection;
        options.InstanceName = "mycombo:";
    });
}
builder.Services.AddSingleton<DailyOutfitCache>();
builder.Services.AddSingleton(TimeProvider.System);

// Blob Storage for clothing item photos (US10, US11, US18)
builder.Services.AddSingleton<IBlobStorageService, AzureBlobStorageService>();

builder.Services.AddControllers()
    // Send enums as text, e.g. "role": "Admin" instead of "role": 2.
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

builder.Services.AddOpenApi();

// WeatherAPI is called only by the backend.
builder.Services.AddHttpClient<IWeatherService, WeatherService>(client =>
{
    client.BaseAddress = new Uri("https://api.weatherapi.com/v1/");
    client.Timeout = TimeSpan.FromSeconds(10);
});

// Who is calling, and what they may do (US82). Until Entra is set up, development and tests
// use the X-User-Id header (see DevUserHeaderHandler); elsewhere every protected endpoint returns 401.
builder.Services.AddAuthentication(DevUserHeaderHandler.SchemeName)
    .AddScheme<DevUserHeaderOptions, DevUserHeaderHandler>(DevUserHeaderHandler.SchemeName, options =>
        options.Enabled = builder.Configuration.GetValue<bool>("Auth:AllowDevUserHeader"));
builder.Services.AddAuthorizationBuilder().AddPermissionPolicies();

// Lets the Expo web build (http://localhost:8081) call the API during development.
builder.Services.AddCors(options =>
    options.AddPolicy("ExpoDev", policy =>
        policy.WithOrigins("http://localhost:8081").AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

if (useInMemoryDb)
{
    using var scope = app.Services.CreateScope();
    DevSeedData.Seed(scope.ServiceProvider.GetRequiredService<AppDbContext>());
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseCors("ExpoDev");
}

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

// Makes Program visible to the integration tests (WebApplicationFactory).
public partial class Program;
