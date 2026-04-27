using Microsoft.AspNetCore.Authorization;

namespace WorkCockpit.Api.Auth;

public static class AuthorizationPolicies
{
    public const string ExecutiveOnly   = "ExecutiveOnly";
    public const string WriteAccess     = "WriteAccess";  // Executive + Delegate
    public const string AnyAuthenticated = "AnyAuthenticated";

    public static void Register(AuthorizationOptions options)
    {
        options.AddPolicy(ExecutiveOnly,    p => p.RequireRole(Roles.Executive));
        options.AddPolicy(WriteAccess,      p => p.RequireRole(Roles.Executive, Roles.Delegate));
        options.AddPolicy(AnyAuthenticated, p => p.RequireAuthenticatedUser());
        options.FallbackPolicy = options.GetPolicy(AnyAuthenticated);
    }
}
