using FluentValidation;
using StarLog.Api.DTOs.Settings;

namespace StarLog.Api.Validators;

public class UpdateEmailSettingsValidator : AbstractValidator<UpdateEmailSettingsDto>
{
    public UpdateEmailSettingsValidator()
    {
        RuleFor(x => x.ReminderSchedule)
            .NotEmpty()
            .When(x => x.ReminderEnabled)
            .WithMessage("Reminder schedule is required when reminders are enabled.");

        RuleFor(x => x.ResourceEmailTemplate)
            .NotEmpty()
            .When(x => x.ReminderEnabled)
            .WithMessage("Resource email template is required when reminders are enabled.");

        RuleFor(x => x.ManagerEmailTemplate)
            .NotEmpty()
            .When(x => x.ReminderEnabled)
            .WithMessage("Manager email template is required when reminders are enabled.");
    }
}
