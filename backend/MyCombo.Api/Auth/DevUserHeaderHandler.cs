using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using MyCombo.Api.Data;

namespace MyCombo.Api.Auth;

public class DevUserHeaderOptions : AuthenticationSchemeOptions
{
    /// <summary>Off unless Auth:AllowDevUserHeader is true (appsettings.Development.json).</summary>
    public bool Enabled { get; set; }
}

/// <summary>
/// TEMPORARY sign-in for development and tests until Microsoft Entra External ID is set up.
/// The caller says who they are with an "X-User-Id: 3" header. The user's role and current
/// permissions are loaded from the database on every request, so a revoked permission
/// stops working on the next request (US82).
///
/// When Entra is configured, replace this scheme with JWT bearer authentication that
/// adds the same claims; the [RequirePermission] checks on the controllers stay as they are.
/// Never enable this in production: anyone could claim to be any user.
/// </summary>
public class DevUserHeaderHandler(
    IOptionsMonitor<DevUserHeaderOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder,
    AppDbContext db)
    : AuthenticationHandler<DevUserHeaderOptions>(options, logger, encoder)
{
    public const string SchemeName = "DevUserHeader";
    public const string HeaderName = "X-User-Id";

    public const string AccountLockedMessage = "This account is locked. Contact MyCombo support.";
    private const string AccountLockedKey = "MyCombo.AccountLocked";

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Options.Enabled || !Request.Headers.TryGetValue(HeaderName, out var value))
        {
            return AuthenticateResult.NoResult();
        }

        if (!int.TryParse(value, out var userId))
        {
            return AuthenticateResult.Fail($"{HeaderName} must be a user id.");
        }

        var user = await db.Users.AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new { u.Id, u.Role, u.LockedAt, Permissions = u.Permissions.Select(p => p.Permission).ToList() })
            .SingleOrDefaultAsync();
        if (user is null)
        {
            return AuthenticateResult.Fail("Unknown user.");
        }

        // US71 – a locked account cannot sign in. Checked on every request, so locking an
        // account ends its active sessions straight away.
        if (user.LockedAt is not null)
        {
            Context.Items[AccountLockedKey] = true;
            return AuthenticateResult.Fail(AccountLockedMessage);
        }

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Role, user.Role.ToString()),
        };
        claims.AddRange(user.Permissions.Select(p => new Claim(PermissionClaims.Type, p.ToString())));

        var principal = new ClaimsPrincipal(new ClaimsIdentity(claims, SchemeName));
        return AuthenticateResult.Success(new AuthenticationTicket(principal, SchemeName));
    }

    /// <summary>A locked account gets 401 with an "Account locked" message the app can show.</summary>
    protected override async Task HandleChallengeAsync(AuthenticationProperties properties)
    {
        if (!Context.Items.ContainsKey(AccountLockedKey))
        {
            await base.HandleChallengeAsync(properties);
            return;
        }

        Response.StatusCode = StatusCodes.Status401Unauthorized;
        await Response.WriteAsJsonAsync(
            new { title = "Account locked", detail = AccountLockedMessage, status = 401 },
            options: null,
            contentType: "application/problem+json");
    }
}
