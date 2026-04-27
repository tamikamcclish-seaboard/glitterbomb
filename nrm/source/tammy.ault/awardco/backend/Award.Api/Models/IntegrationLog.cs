namespace Award.Api.Models;

public enum IntegrationType
{
    ADPSync,
    PayrollExport,
    EmailDelivery,
    ManagerNotification
}

public enum IntegrationDirection
{
    Inbound,
    Outbound
}

public enum IntegrationStatus
{
    Started,
    Completed,
    Failed
}

public class IntegrationLog
{
    public int Id { get; set; }
    public IntegrationType IntegrationType { get; set; }
    public IntegrationStatus Status { get; set; }
    public IntegrationDirection Direction { get; set; }
    public int? RecordCount { get; set; }
    public string? ErrorMessage { get; set; }
    public string? Details { get; set; }
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }
}
