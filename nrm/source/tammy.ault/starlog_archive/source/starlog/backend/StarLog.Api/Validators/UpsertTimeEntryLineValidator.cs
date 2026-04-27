using FluentValidation;
using StarLog.Api.DTOs.TimeEntries;

namespace StarLog.Api.Validators;

public class UpsertTimeEntryLineValidator : AbstractValidator<UpsertTimeEntryLineDto>
{
    public UpsertTimeEntryLineValidator()
    {
        RuleFor(x => x.TaskItemId)
            .GreaterThan(0).WithMessage("TaskItemId is required.");

        RuleFor(x => x.Monday)
            .InclusiveBetween(0, 24).WithMessage("Monday hours must be between 0 and 24.")
            .PrecisionScale(4, 2, ignoreTrailingZeros: true).WithMessage("Monday hours must have at most 2 decimal places.");

        RuleFor(x => x.Tuesday)
            .InclusiveBetween(0, 24).WithMessage("Tuesday hours must be between 0 and 24.")
            .PrecisionScale(4, 2, ignoreTrailingZeros: true).WithMessage("Tuesday hours must have at most 2 decimal places.");

        RuleFor(x => x.Wednesday)
            .InclusiveBetween(0, 24).WithMessage("Wednesday hours must be between 0 and 24.")
            .PrecisionScale(4, 2, ignoreTrailingZeros: true).WithMessage("Wednesday hours must have at most 2 decimal places.");

        RuleFor(x => x.Thursday)
            .InclusiveBetween(0, 24).WithMessage("Thursday hours must be between 0 and 24.")
            .PrecisionScale(4, 2, ignoreTrailingZeros: true).WithMessage("Thursday hours must have at most 2 decimal places.");

        RuleFor(x => x.Friday)
            .InclusiveBetween(0, 24).WithMessage("Friday hours must be between 0 and 24.")
            .PrecisionScale(4, 2, ignoreTrailingZeros: true).WithMessage("Friday hours must have at most 2 decimal places.");
    }
}
