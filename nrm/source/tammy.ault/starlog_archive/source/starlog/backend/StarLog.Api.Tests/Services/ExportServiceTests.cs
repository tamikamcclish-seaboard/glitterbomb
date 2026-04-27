using FluentAssertions;
using QuestPDF.Infrastructure;
using StarLog.Api.Services;
using Xunit;

namespace StarLog.Api.Tests.Services;

public class ExportServiceTests
{
    private readonly ExportService _sut;

    public ExportServiceTests()
    {
        QuestPDF.Settings.License = LicenseType.Community;
        _sut = new ExportService();
    }

    // ── Test data ──

    private record SampleRow(string Name, decimal Hours, DateOnly WeekStart);

    private static List<SampleRow> CreateSampleData(int count = 3)
    {
        var rows = new List<SampleRow>();
        for (var i = 1; i <= count; i++)
        {
            rows.Add(new SampleRow($"User {i}", 40m + i, new DateOnly(2026, 3, 23)));
        }
        return rows;
    }

    // ══════════════════════════════════════════════════
    //  ExportToCsvAsync
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task ExportToCsvAsync_ReturnsValidCsvBytes()
    {
        // Arrange
        var data = CreateSampleData();

        // Act
        var result = await _sut.ExportToCsvAsync(data);

        // Assert
        result.Should().NotBeEmpty();
        var csv = System.Text.Encoding.UTF8.GetString(result);
        csv.Should().Contain("Name");
        csv.Should().Contain("Hours");
    }

    [Fact]
    public async Task ExportToCsvAsync_IncludesAllRowsFromInputData()
    {
        // Arrange
        var data = CreateSampleData(5);

        // Act
        var result = await _sut.ExportToCsvAsync(data);

        // Assert
        var csv = System.Text.Encoding.UTF8.GetString(result);
        var lines = csv.Split('\n', StringSplitOptions.RemoveEmptyEntries);
        // 1 header + 5 data rows
        lines.Length.Should().BeGreaterThanOrEqualTo(6);
        csv.Should().Contain("User 1");
        csv.Should().Contain("User 5");
    }

    // ══════════════════════════════════════════════════
    //  ExportToExcelAsync
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task ExportToExcelAsync_ReturnsValidXlsxBytes()
    {
        // Arrange
        var data = CreateSampleData();

        // Act
        var result = await _sut.ExportToExcelAsync(data, "TestSheet");

        // Assert
        result.Should().NotBeEmpty();
        // XLSX files start with PK zip header (0x50, 0x4B)
        result[0].Should().Be(0x50);
        result[1].Should().Be(0x4B);
    }

    // ══════════════════════════════════════════════════
    //  ExportToPdfAsync
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task ExportToPdfAsync_ReturnsValidPdfBytes()
    {
        // Arrange
        var data = CreateSampleData();

        // Act
        var result = await _sut.ExportToPdfAsync(data, "Test Report");

        // Assert
        result.Should().NotBeEmpty();
        // PDF files start with %PDF
        var header = System.Text.Encoding.ASCII.GetString(result, 0, 4);
        header.Should().Be("%PDF");
    }
}
