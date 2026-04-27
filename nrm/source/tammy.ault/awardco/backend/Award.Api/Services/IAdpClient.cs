namespace Award.Api.Services;

/// <summary>
/// Client for pulling employee data from ADP HRIS.
/// Designed API-first with SFTP file fallback per OQ-03.
/// </summary>
public interface IAdpClient
{
    Task<IReadOnlyList<AdpEmployeeRecord>> GetEmployeesAsync();
}

public record AdpEmployeeRecord(
    string EmployeeId,
    string FileNumber,
    string FirstName,
    string LastName,
    string? Email,
    DateTime BirthDate,
    DateTime HireDate,
    string CostCenter,
    string PayGroup,
    string? ManagerEmployeeId,
    bool HasCompanyEmail
);
