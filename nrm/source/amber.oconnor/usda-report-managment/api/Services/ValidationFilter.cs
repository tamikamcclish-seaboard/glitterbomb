using FluentValidation;

namespace UsdaReportManagement.Api.Services;

/// <summary>
/// Endpoint filter that validates request body using FluentValidation.
/// If validation fails, returns 400 with validation errors.
/// Use: .AddEndpointFilter<ValidationFilter<TRequest>>()
/// </summary>
public class ValidationFilter<T> : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(
        EndpointFilterInvocationContext context,
        EndpointFilterDelegate next)
    {
        var arg = context.Arguments.OfType<T>().FirstOrDefault();
        if (arg is null)
            return await next(context);

        var validator = context.HttpContext.RequestServices.GetService<IValidator<T>>();
        if (validator is null)
            return await next(context);

        var result = await validator.ValidateAsync(arg);
        if (!result.IsValid)
            return Results.ValidationProblem(result.ToDictionary());

        return await next(context);
    }
}
