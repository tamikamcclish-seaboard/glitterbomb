namespace UsdaReportManagement.Api.Services;

public class DuplicateReportNameException(string name)
    : Exception($"A report named '{name}' already exists.");

public class ReportNotFoundException(Guid id)
    : Exception($"Report '{id}' was not found.");
