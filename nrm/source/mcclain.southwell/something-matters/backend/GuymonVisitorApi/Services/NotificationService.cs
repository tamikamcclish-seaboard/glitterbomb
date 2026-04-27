using GuymonVisitorApi.Data;
using GuymonVisitorApi.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace GuymonVisitorApi.Services;

public class NotificationService : INotificationService
{
    private readonly AppDbContext _db;
    private readonly ILogger<NotificationService> _logger;

    public NotificationService(AppDbContext db, ILogger<NotificationService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task SendArrivalNotificationAsync(Visitor visitor)
    {
        // Load host contact if not already loaded
        var contact = visitor.HostContact
            ?? await _db.Contacts.FindAsync(visitor.HostContactId);

        var email = contact?.Email ?? "unknown";

        // Prototype: just log — production would use Graph API
        _logger.LogInformation(
            "Notification sent to {Email} for visitor {FirstName} {LastName}",
            email, visitor.FirstName, visitor.LastName);

        visitor.NotificationStatus = "Sent";
        await _db.SaveChangesAsync();
    }
}
