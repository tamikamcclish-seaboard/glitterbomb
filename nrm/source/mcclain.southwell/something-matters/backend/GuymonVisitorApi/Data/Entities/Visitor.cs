namespace GuymonVisitorApi.Data.Entities;

public class Visitor
{
    public int Id { get; set; }
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public string Company { get; set; } = "";
    public int PurposeId { get; set; }
    public int HostContactId { get; set; }
    public DateOnly SignInDate { get; set; }
    public TimeOnly SignInTime { get; set; }
    public string NotificationStatus { get; set; } = "Pending";
    public DateTime CreatedAt { get; set; }

    // Navigation properties
    public Purpose Purpose { get; set; } = null!;
    public Contact HostContact { get; set; } = null!;
}
