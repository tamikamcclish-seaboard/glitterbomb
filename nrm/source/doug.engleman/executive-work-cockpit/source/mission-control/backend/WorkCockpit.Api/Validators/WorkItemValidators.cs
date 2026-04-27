using FluentValidation;
using WorkCockpit.Api.DTOs;
using WorkCockpit.Api.Services;

namespace WorkCockpit.Api.Validators;

public class CreateWorkItemDtoValidator : AbstractValidator<CreateWorkItemDto>
{
    private static readonly string[] ValidPriorities = ["High", "Medium", "Low"];

    public CreateWorkItemDtoValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Title is required.")
            .MaximumLength(200).WithMessage("Title must not exceed 200 characters.");

        RuleFor(x => x.Priority)
            .NotEmpty().WithMessage("Priority is required.")
            .Must(p => ValidPriorities.Contains(p))
            .WithMessage("Priority must be High, Medium, or Low.");

        RuleFor(x => x.ExpectedUpdateCadenceDays)
            .InclusiveBetween(1, 365)
            .When(x => x.ExpectedUpdateCadenceDays.HasValue)
            .WithMessage("Expected cadence must be between 1 and 365 days.");
    }
}

public class UpdateWorkItemDtoValidator : AbstractValidator<UpdateWorkItemDto>
{
    private static readonly string[] ValidPriorities = ["High", "Medium", "Low"];

    public UpdateWorkItemDtoValidator()
    {
        RuleFor(x => x.Title)
            .MaximumLength(200).WithMessage("Title must not exceed 200 characters.")
            .When(x => x.Title != null);

        RuleFor(x => x.Priority)
            .Must(p => ValidPriorities.Contains(p!))
            .When(x => x.Priority != null)
            .WithMessage("Priority must be High, Medium, or Low.");

        RuleFor(x => x.ExpectedUpdateCadenceDays)
            .InclusiveBetween(1, 365)
            .When(x => x.ExpectedUpdateCadenceDays.HasValue)
            .WithMessage("Expected cadence must be between 1 and 365 days.");
    }
}

public class TransitionDtoValidator : AbstractValidator<TransitionDto>
{
    public TransitionDtoValidator()
    {
        RuleFor(x => x.ToStatus)
            .NotEmpty().WithMessage("ToStatus is required.")
            .Must(s => StateMachine.AllowedTransitions.ContainsKey(s) ||
                       StateMachine.AllowedTransitions.Values.Any(v => v.Contains(s)))
            .WithMessage("ToStatus is not a recognized work item status.");

        RuleFor(x => x.HoldReason)
            .NotEmpty().WithMessage("Hold reason is required when transitioning to On Hold.")
            .MinimumLength(10).WithMessage("Hold reason must be at least 10 characters.")
            .MaximumLength(500).WithMessage("Hold reason must not exceed 500 characters.")
            .When(x => x.ToStatus.Equals("On Hold", StringComparison.OrdinalIgnoreCase));
    }
}

public class CreateUpdateDtoValidator : AbstractValidator<CreateUpdateDto>
{
    public CreateUpdateDtoValidator()
    {
        RuleFor(x => x.EntryText)
            .NotEmpty().WithMessage("Update text is required.")
            .MinimumLength(10).WithMessage("Update text must be at least 10 characters.")
            .MaximumLength(2000).WithMessage("Update text must not exceed 2000 characters.");
    }
}
