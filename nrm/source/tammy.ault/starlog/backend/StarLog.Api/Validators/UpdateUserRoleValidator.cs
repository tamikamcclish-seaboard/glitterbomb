using FluentValidation;
using StarLog.Api.DTOs.Users;
using StarLog.Api.Models.Enums;

namespace StarLog.Api.Validators;

public class UpdateUserRoleValidator : AbstractValidator<UpdateUserRoleDto>
{
    public UpdateUserRoleValidator()
    {
        RuleFor(x => x.Role)
            .NotEmpty().WithMessage("Role is required.")
            .Must(BeAValidRole).WithMessage("Role must be one of: Resource, Manager, Admin.");
    }

    private static bool BeAValidRole(string role)
    {
        return Enum.TryParse<UserRole>(role, ignoreCase: true, out _);
    }
}
