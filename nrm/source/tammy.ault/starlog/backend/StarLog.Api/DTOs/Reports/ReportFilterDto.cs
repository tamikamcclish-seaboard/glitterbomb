using StarLog.Api.Models.Enums;

namespace StarLog.Api.DTOs.Reports;

public class ReportFilterDto
{
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public int? ResourceId { get; set; }
    public int? ProjectId { get; set; }
    public int? TaskId { get; set; }
    public int? WeekNumber { get; set; }
    public ResourceType? ResourceType { get; set; }
    public UserRole? Role { get; set; }
    public int? ManagerId { get; set; }
    public string SortBy { get; set; } = "WeekStartDate";
    public string SortDirection { get; set; } = "desc";
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 25;
}
