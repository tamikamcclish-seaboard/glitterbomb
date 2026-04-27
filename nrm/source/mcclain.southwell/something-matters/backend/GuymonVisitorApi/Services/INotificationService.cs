using GuymonVisitorApi.Data.Entities;

namespace GuymonVisitorApi.Services;

public interface INotificationService
{
    Task SendArrivalNotificationAsync(Visitor visitor);
}
