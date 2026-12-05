# MyCombo API (ASP.NET Core)

The back end for the MyCombo app: an ASP.NET Core Web API (.NET 10) using EF Core and Azure SQL.

## Run it

```powershell
cd backend
dotnet test                        # run the tests
dotnet run --project MyCombo.Api   # API on http://localhost:5127
```

You can ignore the warning `Failed to determine the https port for redirect`. The API runs on plain HTTP locally.

To run the API together with the app, see [Run the app locally](../T4-F26-COMP231/README.md#run-the-app-locally).

### Weather API key (user secret)

The Home screen weather (US34) calls WeatherAPI.com from the API, so the API needs a key. Without one, `GET /api/weather` returns 500 "Weather-api-key is not configured". Everything else still works.

Store the key once as a .NET **user secret**. It is saved in your Windows profile, not in the repo:

```powershell
cd backend
dotnet user-secrets set "Weather-api-key" "<key>" --project MyCombo.Api
dotnet user-secrets list --project MyCombo.Api     # check it
```

Ask a teammate for the key in a direct message, or get a free one at https://www.weatherapi.com (My Account → API Key). To change it, run `set` again; restart the API after any change.

Never put the key in `appsettings*.json`, `launchSettings.json`, the app's `.env.local`, a commit or a group chat.

In Azure, the key can come from Key Vault instead: when `WeatherKeyVaultUri` is set, `Program.cs` loads the vault's secrets.

### Send requests from VS Code

`MyCombo.Api/MyCombo.Api.http` has sample requests for most endpoints. In VS Code, install the **REST Client** extension (Huachao Mao), open the file and click **Send Request** above a request. The `X-User-Id` header sets who is calling (see below). Visual Studio can open the same file.

Use `{{baseUrl}}` for the host in new requests. REST Client does not accept variable names with a dot, like Visual Studio's default `MyCombo.Api_HostAddress`.

With no connection string, the API uses a temporary **in-memory database** with 4 sample users.
Data is lost when the API stops. To use a real SQL Server database, see below.
Alex (user 1) starts with 8 API examples plus all 30 sample clothing items from the frontend.
The imported items use Casual formality because the frontend samples do not define formality;
their style labels are not stored because they do not match the API's style options.

## Permissions and signing in (temporary)

Staff endpoints check permissions (US82). Each role can hold these, and a User Admin can revoke or grant them back:

| Role | Permissions |
|---|---|
| User | none |
| Support | `ViewTickets`, `ReplyToTickets` |
| Admin | `ViewUsers`, `ManageAccounts`, `EditPermissions` |

Protect an endpoint with `[RequirePermission(Permission.ViewUsers)]` (see `Auth/`). Not signed in → 401, missing the permission → 403.

**Until Microsoft Entra External ID is set up**, development and tests say who is calling with a header:

```
X-User-Id: 3        # Jordan Patel, User Admin, in the sample data
```

This only works when `Auth:AllowDevUserHeader` is `true` (set in `appsettings.Development.json`); everywhere else, protected endpoints return 401. In the app, set `EXPO_PUBLIC_DEV_USER_ID=3`. In tests, use `factory.CreateAdminClient()` or `factory.CreateClientAs(userId)`. When Entra is ready, replace `DevUserHeaderHandler` with JWT bearer sign-in that adds the same `permission` claims; the `[RequirePermission]` checks stay.

## Database

### Tables

| Table | Holds | Stories |
|---|---|---|
| `Users` | Accounts and their role (User, Support, Admin) | US05, US70, US77 |
| `ClothingItems` | Wardrobe items and their tags (category, colour, pattern, fit, formality, style) | US07, US10–US18 |
| `Outfits` | Saved outfits with a name and optional tag | US30–US33 |
| `OutfitItems` | Which items are in each outfit | US57 |
| `WearLog` | One row per item worn per day; wear counts are calculated from it | US43–US45, US52–US63 |
| `SupportTickets` | Problems reported by users | US46, US49, US50, US87 |
| `UserPreferredStyles` | Styles each user chose on the Account screen (one row per style) | US07 |
| `UserPermissions` | Staff permissions each account holds (one row per permission) | US82 |

Enums (role, category, fit, formality, style, ticket status) are stored as text, so `SELECT * FROM Users` shows `Admin` instead of `2`.

Delete rules:
- Deleting a **user** deletes their items and tickets. Their outfits and wear log must be deleted by the account-deletion code first (SQL Server allows only one cascade path per table).
- Deleting an **item** removes it from outfits and deletes its wear history.
- Deleting an **outfit** keeps its items (US58). Set `OutfitId` to null on its wear log rows first.

### Create a local database (first time)

You need SQL Server LocalDB, which comes with Visual Studio. Check with `sqllocaldb info`.

```powershell
cd backend
dotnet tool restore                                  # installs dotnet-ef for this repo
dotnet ef database update --project MyCombo.Api      # creates MyComboDev in LocalDB
```

Then run the API against it:

```powershell
$env:ConnectionStrings__DefaultConnection = "Server=(localdb)\MSSQLLocalDB;Database=MyComboDev;Trusted_Connection=True;TrustServerCertificate=True"
dotnet run --project MyCombo.Api
```

### Change the schema (when your story needs a new column or table)

1. Change or add the model in `MyCombo.Api/Models/` and configure it in `Data/AppDbContext.cs`.
2. Create a migration named after your task:
   ```powershell
   dotnet ef migrations add US71_AddIsLocked --project MyCombo.Api --output-dir Data/Migrations
   ```
3. Apply it to your local database: `dotnet ef database update --project MyCombo.Api`
4. Commit the model change **and** the new files in `Data/Migrations/` together.

Never edit a migration that is already on `main`; add a new one instead.
If two PRs both add migrations, the second one to merge must pull `main`, delete its own migration and run `migrations add` again.

### Azure SQL

`dotnet ef` uses LocalDB by default. To run the migrations against another database (for example Azure SQL), set `MYCOMBO_DB` first:

```powershell
$env:MYCOMBO_DB = "<Azure SQL connection string>"
dotnet ef database update --project MyCombo.Api
```

Never commit connection strings or passwords. The deployed API reads `ConnectionStrings__DefaultConnection` from the App Service settings.
The `SeedAlexSampleWardrobe` migration adds the 38 demo wardrobe items for
`alex@example.com` (creating the sample Alex account if needed). It skips item names already in
that wardrobe, so applying it to an existing database does not duplicate those samples. This is
demo data; apply the migration only to databases where you want the sample wardrobe.
