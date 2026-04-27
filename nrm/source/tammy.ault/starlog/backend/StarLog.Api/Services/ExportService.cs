using System.Globalization;
using System.Reflection;
using System.Text.RegularExpressions;
using ClosedXML.Excel;
using CsvHelper;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace StarLog.Api.Services;

public class ExportService : IExportService
{
    private const string SeaboardBlue = "#02519B";

    public Task<byte[]> ExportToCsvAsync<T>(IEnumerable<T> data)
    {
        using var stream = new MemoryStream();
        using (var writer = new StreamWriter(stream, leaveOpen: true))
        using (var csv = new CsvWriter(writer, CultureInfo.InvariantCulture))
        {
            csv.WriteRecords(data);
        }

        return Task.FromResult(stream.ToArray());
    }

    public Task<byte[]> ExportToExcelAsync<T>(IEnumerable<T> data, string sheetName)
    {
        var properties = typeof(T).GetProperties(BindingFlags.Public | BindingFlags.Instance);
        var items = data.ToList();

        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add(sheetName);

        // Headers — Seaboard primary blue background, white bold text
        for (var i = 0; i < properties.Length; i++)
        {
            var cell = worksheet.Cell(1, i + 1);
            cell.Value = FormatHeaderName(properties[i].Name);
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml(SeaboardBlue);
            cell.Style.Font.FontColor = XLColor.White;
            cell.Style.Font.Bold = true;
        }

        // Data rows
        for (var row = 0; row < items.Count; row++)
        {
            for (var col = 0; col < properties.Length; col++)
            {
                var value = properties[col].GetValue(items[row]);
                SetCellValue(worksheet.Cell(row + 2, col + 1), value);
            }
        }

        // Freeze header row + auto-fit columns
        worksheet.SheetView.FreezeRows(1);
        worksheet.Columns().AdjustToContents();

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return Task.FromResult(stream.ToArray());
    }

    public Task<byte[]> ExportToPdfAsync<T>(IEnumerable<T> data, string reportTitle)
    {
        var properties = typeof(T).GetProperties(BindingFlags.Public | BindingFlags.Instance);
        var items = data.ToList();

        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4.Landscape());
                page.Margin(30);
                page.DefaultTextStyle(x => x.FontSize(9));

                page.Header().Column(column =>
                {
                    column.Item()
                        .Background(SeaboardBlue)
                        .Padding(10)
                        .Text(reportTitle)
                        .FontSize(16).FontColor(Colors.White).Bold();

                    column.Item()
                        .PaddingTop(5)
                        .Text($"Generated: {DateTime.UtcNow:yyyy-MM-dd HH:mm} UTC")
                        .FontSize(8).FontColor(Colors.Grey.Medium);
                });

                page.Content().PaddingTop(10).Table(table =>
                {
                    table.ColumnsDefinition(columns =>
                    {
                        for (var i = 0; i < properties.Length; i++)
                            columns.RelativeColumn();
                    });

                    table.Header(header =>
                    {
                        foreach (var prop in properties)
                        {
                            header.Cell()
                                .Background(SeaboardBlue)
                                .Padding(4)
                                .Text(FormatHeaderName(prop.Name))
                                .FontColor(Colors.White)
                                .Bold()
                                .FontSize(8);
                        }
                    });

                    foreach (var item in items)
                    {
                        foreach (var prop in properties)
                        {
                            var value = prop.GetValue(item);
                            table.Cell()
                                .BorderBottom(0.5f)
                                .BorderColor(Colors.Grey.Lighten2)
                                .Padding(4)
                                .Text(FormatValue(value))
                                .FontSize(8);
                        }
                    }
                });

                page.Footer().AlignCenter().Text(x =>
                {
                    x.Span("Page ");
                    x.CurrentPageNumber();
                    x.Span(" of ");
                    x.TotalPages();
                });
            });
        });

        var bytes = document.GeneratePdf();
        return Task.FromResult(bytes);
    }

    private static string FormatHeaderName(string propertyName)
    {
        return Regex.Replace(propertyName, "(?<!^)([A-Z])", " $1");
    }

    private static string FormatValue(object? value) => value switch
    {
        null => string.Empty,
        decimal d => d.ToString("N2"),
        DateOnly d => d.ToString("yyyy-MM-dd"),
        DateTime d => d.ToString("yyyy-MM-dd"),
        bool b => b ? "Yes" : "No",
        _ => value.ToString() ?? string.Empty
    };

    private static void SetCellValue(IXLCell cell, object? value)
    {
        switch (value)
        {
            case null:
                cell.Value = Blank.Value;
                break;
            case decimal d:
                cell.Value = (double)d;
                cell.Style.NumberFormat.Format = "#,##0.00";
                break;
            case int i:
                cell.Value = i;
                break;
            case DateOnly d:
                cell.Value = d.ToDateTime(TimeOnly.MinValue);
                cell.Style.NumberFormat.Format = "yyyy-MM-dd";
                break;
            case bool b:
                cell.Value = b ? "Yes" : "No";
                break;
            default:
                cell.Value = value.ToString() ?? string.Empty;
                break;
        }
    }
}
