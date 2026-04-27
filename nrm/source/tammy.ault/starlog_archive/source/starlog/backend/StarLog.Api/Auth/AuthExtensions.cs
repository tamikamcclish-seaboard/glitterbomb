using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;

namespace StarLog.Api.Auth;

public static class AuthExtensions
{
    /// <summary>
    /// Registers SWA authentication (production) or Dev authentication (development).
    /// No MSAL libraries — SWA handles token validation via X-MS-CLIENT-PRINCIPAL header.
    /// </summary>
    public static IServiceCollection AddSwaAuthentication(
        this IServiceCollection services, IWebHostEnvironment environment)
    {
        if (environment.IsDevelopment())
        {
            services.AddAuthentication("Dev")
                .AddScheme<AuthenticationSchemeOptions, DevAuthHandler>("Dev", null);
        }
        else
        {
            services.AddAuthentication("SwaAuth")
                .AddScheme<AuthenticationSchemeOptions, SwaAuthHandler>("SwaAuth", null);
        }

        return services;
    }

    /// <summary>
    /// Registers role-based authorization policies with hierarchical role checking.
    /// In Development mode, all policies pass unconditionally (no auth required).
    /// Policies: RequireResource, RequireManager, RequireAdmin.
    /// </summary>
    public static IServiceCollection AddStarLogAuthorization(
        this IServiceCollection services, IWebHostEnvironment environment)
    {
        services.AddAuthorization(options =>
        {
            if (environment.IsDevelopment())
            {
                // Dev mode: no auth required on any endpoint
                options.AddPolicy("RequireResource", policy =>
                    policy.RequireAssertion(_ => true));
                options.AddPolicy("RequireManager", policy =>
                    policy.RequireAssertion(_ => true));
                options.AddPolicy("RequireAdmin", policy =>
                    policy.RequireAssertion(_ => true));
                // No fallback policy — all endpoints are open
                options.FallbackPolicy = null;
            }
            else
            {
                options.AddPolicy("RequireResource", policy =>
                    policy.Requirements.Add(new RoleRequirement("Resource")));
                options.AddPolicy("RequireManager", policy =>
                    policy.Requirements.Add(new RoleRequirement("Manager")));
                options.AddPolicy("RequireAdmin", policy =>
                    policy.Requirements.Add(new RoleRequirement("Admin")));
                options.FallbackPolicy = new AuthorizationPolicyBuilder()
                    .RequireAuthenticatedUser()
                    .Build();
            }
        });

        services.AddSingleton<IAuthorizationHandler, RoleAuthorizationHandler>();

        return services;
    }
}
