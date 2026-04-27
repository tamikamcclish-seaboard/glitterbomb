using FluentValidation;
using StarLog.Api.DTOs.Tasks;
using StarLog.Api.Models.Enums;

namespace StarLog.Api.Validators;

public class UpdateTaskItemValidator : AbstractValidator<UpdateTaskItemDto>
{
    public UpdateTaskItemValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Task name is required.")
            .MaximumLength(200).WithMessage("Task name must not exceed 200 characters.");

        RuleFor(x => x.Category)
            .NotEmpty().WithMessage("Category is required.")
            .Must(BeAValidCategory).WithMessage("Category must be a valid TaskCategory value.");

        RuleFor(x => x.ProjectId)
            .NotNull().WithMessage("ProjectId is required when category is Project.")
            .When(x => x.Category.Equals("Project", StringComparison.OrdinalIgnoreCase));
    }

    private static bool BeAValidCategory(string category)
    {
        return Enum.TryParse<TaskCategory>(category, ignoreCase: true, out _);
    }
}
