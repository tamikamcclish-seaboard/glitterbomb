using FluentValidation;
using StarLog.Api.DTOs.TimeEntries;

namespace StarLog.Api.Validators;

public class UpsertTimeEntryValidator : AbstractValidator<UpsertTimeEntryDto>
{
    public UpsertTimeEntryValidator()
    {
        RuleFor(x => x.WeekStartDate)
            .NotEmpty().WithMessage("WeekStartDate is required.")
            .Must(d => d.DayOfWeek == DayOfWeek.Monday)
            .WithMessage("WeekStartDate must be a Monday.");

        RuleFor(x => x.Lines)
            .NotEmpty().WithMessage("At least one time entry line is required.");

        RuleForEach(x => x.Lines)
            .SetValidator(new UpsertTimeEntryLineValidator());
    }
}
