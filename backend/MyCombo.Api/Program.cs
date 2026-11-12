using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using MyCombo.Api.Data;

var builder = WebApplication.CreateBuilder(args);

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

builder.Services.AddControllers()
    // Send enums as text, e.g. "role": "Admin" instead of "role": 2.
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

builder.Services.AddOpenApi();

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

app.UseAuthorization();

app.MapControllers();

app.Run();

// Makes Program visible to the integration tests (WebApplicationFactory).
public partial class Program;
