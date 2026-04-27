namespace StarLog.Api.Services;

public interface IExportService
{
    Task<byte[]> ExportToCsvAsync<T>(IEnumerable<T> data);
    Task<byte[]> ExportToExcelAsync<T>(IEnumerable<T> data, string sheetName);
    Task<byte[]> ExportToPdfAsync<T>(IEnumerable<T> data, string reportTitle);
}
