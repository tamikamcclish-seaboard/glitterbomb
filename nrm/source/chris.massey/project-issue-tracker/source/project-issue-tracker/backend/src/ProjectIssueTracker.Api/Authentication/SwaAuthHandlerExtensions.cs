using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.DependencyInjection;

namespace ProjectIssueTracker.Api.Authentication;

public static class SwaAuthHandlerExtensions
{
    public static IServiceCollection AddSwaAuthentication(this IServiceCollection services)
    {
        services.AddAuthentication(SwaAuthHandler.SchemeName)
                .AddScheme<AuthenticationSchemeOptions, SwaAuthHandler>(SwaAuthHandler.SchemeName, null);
        return services;
    }
}
