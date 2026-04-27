namespace UsdaReportManagement.Api.Auth;

/// <summary>
/// Endpoint filter that rejects unauthenticated requests with 401 Unauthorized.
/// Register on all route groups via .AddEndpointFilter&lt;RequireAuthFilter&gt;().
/// </summary>
public class RequireAuthFilter : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(
        EndpointFilterInvocationContext context,
        EndpointFilterDelegate next)
    {
        var userIdentity = context.HttpContext.GetUserIdentity();
        if (userIdentity is null)
            return Results.Unauthorized();

        return await next(context);
    }
}
