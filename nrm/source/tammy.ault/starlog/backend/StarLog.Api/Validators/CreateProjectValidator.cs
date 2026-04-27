using FluentValidation;
using StarLog.Api.DTOs.Projects;

namespace StarLog.Api.Validators;

public class CreateProjectValidator : AbstractValidator<CreateProjectDto>
{
    public CreateProjectValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Project name is required.")
            .MaximumLength(200).WithMessage("Project name must not exceed 200 characters.");

        RuleFor(x => x.AllocatedHours)
            .GreaterThanOrEqualTo(0).When(x => x.AllocatedHours.HasValue)
            .WithMessage("Allocated hours must be zero or positive.");
    }
}
