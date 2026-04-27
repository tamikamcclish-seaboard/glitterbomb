namespace Award.Api.Models;

public class Employee
{
    public int Id { get; set; }
    public string AdpEmployeeId { get; set; } = string.Empty;
    public string FileNumber { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string? Email { get; set; }
    public DateTime BirthDate { get; set; }
    public DateTime HireDate { get; set; }
    public string CostCenter { get; set; } = string.Empty;
    public string PayGroup { get; set; } = string.Empty;
    public int? ManagerId { get; set; }
    public bool HasCompanyEmail { get; set; }
    public bool IsActive { get; set; } = true;
    public string? EntraObjectId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? LastSyncedAt { get; set; }

    public Employee? Manager { get; set; }
    public ICollection<Employee> DirectReports { get; set; } = new List<Employee>();
    public ICollection<RecognitionEvent> RecognitionEvents { get; set; } = new List<RecognitionEvent>();
    public ICollection<RewardTransaction> RewardTransactions { get; set; } = new List<RewardTransaction>();
    public ICollection<PhysicalCardQueue> PhysicalCards { get; set; } = new List<PhysicalCardQueue>();

    public string FullName => $"{FirstName} {LastName}";
}
