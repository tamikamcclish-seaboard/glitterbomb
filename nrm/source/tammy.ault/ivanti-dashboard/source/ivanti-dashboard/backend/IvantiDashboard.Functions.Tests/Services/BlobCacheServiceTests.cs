namespace IvantiDashboard.Functions.Tests.Services;

using System.Text.Json;
using Azure;
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using IvantiDashboard.Functions.Models;
using IvantiDashboard.Functions.Services;
using Moq;

public class BlobCacheServiceTests
{
    private readonly Mock<BlobContainerClient> _containerClientMock;
    private readonly BlobCacheService _sut;

    public BlobCacheServiceTests()
    {
        _containerClientMock = new Mock<BlobContainerClient>();
        _containerClientMock
            .Setup(c => c.CreateIfNotExistsAsync(
                It.IsAny<PublicAccessType>(),
                It.IsAny<IDictionary<string, string>>(),
                It.IsAny<BlobContainerEncryptionScopeOptions>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Response<BlobContainerInfo>)null!);

        _sut = new BlobCacheService(_containerClientMock.Object);
    }

    private Mock<BlobClient> SetupBlobClient(string blobName)
    {
        var blobClientMock = new Mock<BlobClient>();
        _containerClientMock
            .Setup(c => c.GetBlobClient(blobName))
            .Returns(blobClientMock.Object);
        return blobClientMock;
    }

    [Fact]
    public async Task WriteDashboardDataAsync_UploadsJsonBlobWithCorrectContent()
    {
        // Arrange
        var blobClientMock = SetupBlobClient("dashboard-data.json");
        blobClientMock
            .Setup(b => b.UploadAsync(
                It.IsAny<BinaryData>(),
                It.IsAny<bool>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(Mock.Of<Response<BlobContentInfo>>());

        var data = CreateTestDashboardData();

        // Act
        await _sut.WriteDashboardDataAsync(data);

        // Assert
        blobClientMock.Verify(b => b.UploadAsync(
            It.Is<BinaryData>(d => VerifyDashboardDataJson(d, data)),
            true,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ReadDashboardDataAsync_DeserializesExistingBlob()
    {
        // Arrange
        var expected = CreateTestDashboardData();
        var json = JsonSerializer.Serialize(expected);
        var blobClientMock = SetupBlobClient("dashboard-data.json");

        var downloadResult = BlobsModelFactory.BlobDownloadResult(
            content: BinaryData.FromString(json));
        blobClientMock
            .Setup(b => b.DownloadContentAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(Response.FromValue(downloadResult, Mock.Of<Response>()));

        // Act
        var result = await _sut.ReadDashboardDataAsync();

        // Assert
        Assert.NotNull(result);
        Assert.Equal(expected.Incidents.Count, result.Incidents.Count);
        Assert.Equal(expected.Incidents[0].TicketId, result.Incidents[0].TicketId);
        Assert.Equal(expected.Incidents[0].Title, result.Incidents[0].Title);
        Assert.Equal(expected.Problems.Count, result.Problems.Count);
        Assert.Equal(expected.Problems[0].TicketId, result.Problems[0].TicketId);
        Assert.Equal(expected.LastRefresh, result.LastRefresh);
    }

    [Fact]
    public async Task ReadDashboardDataAsync_ReturnsNullWhenBlobNotFound()
    {
        // Arrange
        var blobClientMock = SetupBlobClient("dashboard-data.json");
        blobClientMock
            .Setup(b => b.DownloadContentAsync(It.IsAny<CancellationToken>()))
            .ThrowsAsync(new RequestFailedException(404, "Blob not found"));

        // Act
        var result = await _sut.ReadDashboardDataAsync();

        // Assert
        Assert.Null(result);
    }

    [Fact]
    public async Task WriteDashboardDataAsync_OverwritesExistingBlob()
    {
        // Arrange
        var blobClientMock = SetupBlobClient("dashboard-data.json");
        blobClientMock
            .Setup(b => b.UploadAsync(
                It.IsAny<BinaryData>(),
                It.IsAny<bool>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(Mock.Of<Response<BlobContentInfo>>());

        var data = CreateTestDashboardData();

        // Act
        await _sut.WriteDashboardDataAsync(data);

        // Assert — verify overwrite: true is always passed
        blobClientMock.Verify(b => b.UploadAsync(
            It.IsAny<BinaryData>(),
            It.Is<bool>(overwrite => overwrite),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task WriteRefreshStatusAsync_UploadsJsonBlobWithCorrectContent()
    {
        // Arrange
        var blobClientMock = SetupBlobClient("refresh-status.json");
        blobClientMock
            .Setup(b => b.UploadAsync(
                It.IsAny<BinaryData>(),
                It.IsAny<bool>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(Mock.Of<Response<BlobContentInfo>>());

        var status = CreateTestRefreshStatus();

        // Act
        await _sut.WriteRefreshStatusAsync(status);

        // Assert
        blobClientMock.Verify(b => b.UploadAsync(
            It.Is<BinaryData>(d => VerifyRefreshStatusJson(d, status)),
            true,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ReadRefreshStatusAsync_DeserializesExistingBlob()
    {
        // Arrange
        var expected = CreateTestRefreshStatus();
        var json = JsonSerializer.Serialize(expected);
        var blobClientMock = SetupBlobClient("refresh-status.json");

        var downloadResult = BlobsModelFactory.BlobDownloadResult(
            content: BinaryData.FromString(json));
        blobClientMock
            .Setup(b => b.DownloadContentAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(Response.FromValue(downloadResult, Mock.Of<Response>()));

        // Act
        var result = await _sut.ReadRefreshStatusAsync();

        // Assert
        Assert.NotNull(result);
        Assert.Equal(expected.LastRefresh, result.LastRefresh);
        Assert.Equal(expected.Status, result.Status);
        Assert.Equal(expected.NextScheduled, result.NextScheduled);
    }

    [Fact]
    public async Task ReadRefreshStatusAsync_ReturnsNullWhenBlobNotFound()
    {
        // Arrange
        var blobClientMock = SetupBlobClient("refresh-status.json");
        blobClientMock
            .Setup(b => b.DownloadContentAsync(It.IsAny<CancellationToken>()))
            .ThrowsAsync(new RequestFailedException(404, "Blob not found"));

        // Act
        var result = await _sut.ReadRefreshStatusAsync();

        // Assert
        Assert.Null(result);
    }

    // --- Test data helpers ---

    private static DashboardData CreateTestDashboardData()
    {
        return new DashboardData
        {
            Incidents = new List<Incident>
            {
                new()
                {
                    TicketId = "INC001",
                    Title = "Server Down",
                    Description = "Production server is unresponsive",
                    Status = "Open",
                    Owner = "john.doe",
                    Priority = "High",
                    CreatedDate = DateTimeOffset.Parse("2026-04-15T10:00:00Z"),
                    LastUpdated = DateTimeOffset.Parse("2026-04-15T12:00:00Z")
                }
            },
            Problems = new List<Problem>
            {
                new()
                {
                    TicketId = "PRB001",
                    Title = "Recurring Outages",
                    Description = "Server outages happening weekly",
                    Status = "Investigating",
                    Owner = "jane.smith",
                    CreatedDate = DateTimeOffset.Parse("2026-04-10T08:00:00Z"),
                    LastUpdated = DateTimeOffset.Parse("2026-04-14T16:00:00Z")
                }
            },
            LastRefresh = DateTimeOffset.Parse("2026-04-15T12:30:00Z")
        };
    }

    private static RefreshStatus CreateTestRefreshStatus()
    {
        return new RefreshStatus
        {
            LastRefresh = DateTimeOffset.Parse("2026-04-15T12:30:00Z"),
            Status = "Success",
            NextScheduled = "2026-04-15T13:00:00Z"
        };
    }

    private static bool VerifyDashboardDataJson(BinaryData binaryData, DashboardData expected)
    {
        var deserialized = JsonSerializer.Deserialize<DashboardData>(binaryData.ToString());
        return deserialized is not null
            && deserialized.Incidents.Count == expected.Incidents.Count
            && deserialized.Incidents[0].TicketId == expected.Incidents[0].TicketId
            && deserialized.Problems.Count == expected.Problems.Count;
    }

    private static bool VerifyRefreshStatusJson(BinaryData binaryData, RefreshStatus expected)
    {
        var deserialized = JsonSerializer.Deserialize<RefreshStatus>(binaryData.ToString());
        return deserialized is not null
            && deserialized.Status == expected.Status
            && deserialized.LastRefresh == expected.LastRefresh;
    }
}
