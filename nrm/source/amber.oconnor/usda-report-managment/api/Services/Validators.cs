using FluentValidation;
using UsdaReportManagement.Api.Models;

namespace UsdaReportManagement.Api.Services;

public class AddReportRequestValidator : AbstractValidator<AddReportRequest>
{
    private static readonly string[] AllowedPrograms = ["MPR", "MARS"];
    private static readonly string[] AllowedFrequencies = ["Daily", "Weekly", "Monthly", "Quarterly", "Annual"];

    public AddReportRequestValidator()
    {
        RuleFor(x => x.ReportName).NotEmpty().MaximumLength(255);
        RuleFor(x => x.ReportProgram).NotEmpty().Must(p => AllowedPrograms.Contains(p))
            .WithMessage("Report program must be MPR or MARS.");
        RuleFor(x => x.UsdaCategory).NotEmpty().MaximumLength(255);
        RuleFor(x => x.SourceUrl).NotEmpty()
            .Must(url => Uri.TryCreate(url, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps)
            .WithMessage("Source URL must be a valid HTTPS URL.");
        RuleFor(x => x.Frequency).NotEmpty().Must(f => AllowedFrequencies.Contains(f))
            .WithMessage($"Frequency must be one of: {string.Join(", ", AllowedFrequencies)}.");
        RuleFor(x => x.DataStartDate).NotEmpty().LessThanOrEqualTo(DateOnly.FromDateTime(DateTime.UtcNow))
            .WithMessage("Data start date must be today or in the past.");
    }
}

public class InactivateReportRequestValidator : AbstractValidator<InactivateReportRequest>
{
    public InactivateReportRequestValidator()
    {
        RuleFor(x => x.Reason).NotEmpty().MinimumLength(10).MaximumLength(500)
            .WithMessage("Reason must be between 10 and 500 characters.");
    }
}
