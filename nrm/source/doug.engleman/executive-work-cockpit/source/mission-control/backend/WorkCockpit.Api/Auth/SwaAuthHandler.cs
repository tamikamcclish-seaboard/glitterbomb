using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

namespace WorkCockpit.Api.Auth;

/// <summary>
/// Pass-through authentication handler for Azure Static Web Apps.
/// SwaAuthMiddleware already decoded X-MS-CLIENT-PRINCIPAL and set HttpContext.User.
/// This handler confirms the pre-populated identity so [Authorize] attributes work.
/// </summary>
public class SwaAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
{
    public SwaAuthHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        System.Text.Encodings.Web.UrlEncoder encoder)
        : base(options, logger, encoder) { }

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (Context.User?.Identity?.IsAuthenticated == true)
        {
            var ticket = new AuthenticationTicket(Context.User, Scheme.Name);
            return Task.FromResult(AuthenticateResult.Success(ticket));
        }

        return Task.FromResult(AuthenticateResult.NoResult());
    }
}
