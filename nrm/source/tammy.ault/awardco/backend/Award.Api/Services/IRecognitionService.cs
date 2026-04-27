using Award.Api.DTOs.Employees;

namespace Award.Api.Services;

public interface IRecognitionService
{
    Task<RecognitionRunResult> RunDailyRecognitionAsync(DateTime date);
    Task<RecognitionRunResult> RunManualRecognitionAsync(DateTime date);
    Task SendManagerNotificationsAsync(DateTime date, int daysAhead);
}

public record RecognitionRunResult(
    int BirthdaysDetected,
    int ServiceAnniversariesDetected,
    int MilestoneAnniversariesDetected,
    int FirstDaysDetected,
    int EmailsSent,
    int CardsQueued,
    int RewardsCreated,
    string? ErrorMessage
)
{
    public int TotalEvents => BirthdaysDetected + ServiceAnniversariesDetected + MilestoneAnniversariesDetected + FirstDaysDetected;
}
