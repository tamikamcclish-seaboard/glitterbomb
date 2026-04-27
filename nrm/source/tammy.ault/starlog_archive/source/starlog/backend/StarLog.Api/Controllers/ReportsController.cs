using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StarLog.Api.DTOs.Reports;
using StarLog.Api.Models.Enums;
using StarLog.Api.Repositories;
using StarLog.Api.Services;

namespace StarLog.Api.Controllers;

[ApiController]
[Route("api/reports")]
public class ReportsController : ControllerBase
{
    private readonly IReportService _reportService;
    private readonly IExportService _exportService;
    private readonly IUserService _userService;
    private readonly IUserRepository _userRepository;

    public ReportsController(
        IReportService reportService,
        IExportService exportService,
        IUserService userService,
        IUserRepository userRepository)
    {
        _reportService = reportService;
        _exportService = exportService;
        _userService = userService;
        _userRepository = userRepository;
    }

    [HttpGet("by-resource")]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> GetByResourceReport([FromQuery] ReportFilterDto filter)
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return Unauthorized(new { status = 401, title = "Unauthorized", detail = "User not found." });

        var scopedUserIds = await GetScopedUserIdsAsync(currentUser);
        var result = await _reportService.GetByResourceReportAsync(filter, scopedUserIds);
        return Ok(result);
    }

    [HttpGet("by-project")]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> GetByProjectReport([FromQuery] ReportFilterDto filter)
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return Unauthorized(new { status = 401, title = "Unauthorized", detail = "User not found." });

        var scopedUserIds = await GetScopedUserIdsAsync(currentUser);
        var result = await _reportService.GetByProjectReportAsync(filter, scopedUserIds);
        return Ok(result);
    }

    [HttpGet("utilization")]
    [Authorize(Policy = "RequireManager")]
    public async Task<IActionResult> GetUtilizationReport([FromQuery] ReportFilterDto filter)
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return Unauthorized(new { status = 401, title = "Unauthorized", detail = "User not found." });

        var scopedUserIds = await GetScopedUserIdsAsync(currentUser);
        var result = await _reportService.GetUtilizationReportAsync(filter, scopedUserIds);
        return Ok(result);
    }

    [HttpGet("export")]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> ExportReport(
        [FromQuery] string format,
        [FromQuery] string reportType,
        [FromQuery] ReportFilterDto filter)
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return Unauthorized(new { status = 401, title = "Unauthorized", detail = "User not found." });

        // Utilization requires Manager or Admin
        if (reportType == "utilization" &&
            currentUser.Role != UserRole.Admin.ToString() &&
            currentUser.Role != UserRole.Manager.ToString())
        {
            return Forbid();
        }

        var scopedUserIds = await GetScopedUserIdsAsync(currentUser);

        byte[] fileBytes;
        string sheetName;

        switch (reportType?.ToLowerInvariant())
        {
            case "by-resource":
                sheetName = "By Resource";
                var resourceData = await _reportService.GetAllByResourceReportAsync(filter, scopedUserIds);
                fileBytes = await GenerateExportAsync(resourceData, format, sheetName, $"StarLog Report — By Resource");
                break;
            case "by-project":
                sheetName = "By Project";
                var projectData = await _reportService.GetAllByProjectReportAsync(filter, scopedUserIds);
                fileBytes = await GenerateExportAsync(projectData, format, sheetName, $"StarLog Report — By Project");
                break;
            case "utilization":
                sheetName = "Utilization";
                var utilizationData = await _reportService.GetAllUtilizationReportAsync(filter, scopedUserIds);
                fileBytes = await GenerateExportAsync(utilizationData, format, sheetName, $"StarLog Report — Utilization");
                break;
            default:
                return BadRequest(new { status = 400, title = "Bad Request", detail = "Invalid reportType. Must be by-resource, by-project, or utilization." });
        }

        var (contentType, extension) = GetContentTypeAndExtension(format);
        if (contentType is null)
            return BadRequest(new { status = 400, title = "Bad Request", detail = "Invalid format. Must be csv, xlsx, or pdf." });

        var fileName = $"starlog-report-{reportType}-{DateTime.UtcNow:yyyyMMdd}.{extension}";
        return File(fileBytes, contentType, fileName);
    }

    private async Task<byte[]> GenerateExportAsync<T>(IEnumerable<T> data, string? format, string sheetName, string title)
    {
        return format?.ToLowerInvariant() switch
        {
            "csv" => await _exportService.ExportToCsvAsync(data),
            "xlsx" => await _exportService.ExportToExcelAsync(data, sheetName),
            "pdf" => await _exportService.ExportToPdfAsync(data, title),
            _ => throw new ArgumentException("Invalid export format")
        };
    }

    private static (string? ContentType, string Extension) GetContentTypeAndExtension(string? format)
    {
        return format?.ToLowerInvariant() switch
        {
            "csv" => ("text/csv", "csv"),
            "xlsx" => ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx"),
            "pdf" => ("application/pdf", "pdf"),
            _ => (null, string.Empty)
        };
    }

    /// <summary>
    /// Returns scoped user IDs based on the current user's role:
    /// - Admin: null (no restriction — all users)
    /// - Manager: own ID + direct reports' IDs
    /// - Resource: own ID only
    /// </summary>
    private async Task<List<int>?> GetScopedUserIdsAsync(DTOs.Users.CurrentUserDto currentUser)
    {
        if (currentUser.Role == UserRole.Admin.ToString())
            return null; // null = no restriction

        if (currentUser.Role == UserRole.Manager.ToString())
        {
            var directReports = await _userRepository.GetByManagerIdAsync(currentUser.Id);
            var ids = directReports.Select(u => u.Id).ToList();
            ids.Add(currentUser.Id);
            return ids;
        }

        // Resource — own data only
        return new List<int> { currentUser.Id };
    }
}
