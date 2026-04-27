using FluentValidation;
using StarLog.Api.DTOs.Users;

namespace StarLog.Api.Validators;

public class UpdateUserManagerValidator : AbstractValidator<UpdateUserManagerDto>
{
    public UpdateUserManagerValidator()
    {
        RuleFor(x => x.ManagerId)
            .GreaterThan(0).WithMessage("ManagerId must be a valid user ID.");
    }
}
