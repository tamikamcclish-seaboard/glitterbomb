namespace GuymonVisitorApi.Models;

public class VisitorResponse
{
    public int Id { get; set; }
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public string Company { get; set; } = "";
    public string PurposeName { get; set; } = "";
    public string HostContactName { get; set; } = "";
    public string HostContactEmail { get; set; } = "";
    public DateOnly SignInDate { get; set; }
    public TimeOnly SignInTime { get; set; }
    public string NotificationStatus { get; set; } = "";
}
