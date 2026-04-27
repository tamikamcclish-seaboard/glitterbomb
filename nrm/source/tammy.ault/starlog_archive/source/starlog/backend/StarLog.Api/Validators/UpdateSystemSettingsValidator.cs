using FluentValidation;
using StarLog.Api.DTOs.Settings;

namespace StarLog.Api.Validators;

public class UpdateSystemSettingsValidator : AbstractValidator<UpdateSystemSettingsDto>
{
    public UpdateSystemSettingsValidator()
    {
        RuleFor(x => x.StandardWorkWeekHours)
            .InclusiveBetween(1, 168)
            .WithMessage("Standard work week hours must be between 1 and 168.");

        RuleFor(x => x.OverThresholdHours)
            .GreaterThanOrEqualTo(x => x.StandardWorkWeekHours)
            .WithMessage("Over-threshold hours must be greater than or equal to standard work week hours.");

        RuleFor(x => x.DataRetentionMonths)
            .InclusiveBetween(1, 120)
            .WithMessage("Data retention must be between 1 and 120 months.");
    }
}
