using Award.Api.Models;

namespace Award.Api.Services;

public interface IEmailService
{
    Task SendRecognitionEmailAsync(Employee employee, RecognitionEvent recognitionEvent, RecognitionRule rule);
    Task SendManagerNotificationAsync(Employee manager, Employee employee, RecognitionEvent recognitionEvent);
    Task SendRewardConfirmationEmailAsync(Employee employee, RewardTransaction reward);
}
