namespace IvantiDashboard.Functions.Tests.Functions;

using System.Net;
using IvantiDashboard.Functions.Functions;
using IvantiDashboard.Functions.Models;
using IvantiDashboard.Functions.Services;
using Moq;

public class GetDashboardDataFunctionTests
{
    private readonly Mock<IBlobCacheService> _cacheServiceMock = new();
    private readonly GetDashboardDataFunction _sut;

    public GetDashboardDataFunctionTests()
    {
        _sut = new GetDashboardDataFunction(_cacheServiceMock.Object);
    }

    [Fact]
    public async Task Run_Returns200WithCachedData_WhenCacheExists()
    {
        // Arrange
        var cachedData = new DashboardData
        {
            Incidents = new List<Incident> { new() { TicketId = "INC-001", Title = "Server outage" } },
            Problems = new List<Problem> { new() { TicketId = "PRB-001", Title = "Network issue" } },
            LastRefresh = DateTimeOffset.UtcNow
        };
        _cacheServiceMock.Setup(c => c.ReadDashboardDataAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(cachedData);

        var context = FunctionTestHelpers.CreateMockContext();
        var request = FunctionTestHelpers.CreateMockHttpRequest(context.Object);

        // Act
        var result = await _sut.Run(request, CancellationToken.None);

        // Assert
        Assert.Equal(HttpStatusCode.OK, result.StatusCode);
        _cacheServiceMock.Verify(c => c.ReadDashboardDataAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Run_Returns503_WhenCacheIsNull()
    {
        // Arrange
        _cacheServiceMock.Setup(c => c.ReadDashboardDataAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync((DashboardData?)null);

        var context = FunctionTestHelpers.CreateMockContext();
        var request = FunctionTestHelpers.CreateMockHttpRequest(context.Object);

        // Act
        var result = await _sut.Run(request, CancellationToken.None);

        // Assert
        Assert.Equal(HttpStatusCode.ServiceUnavailable, result.StatusCode);
    }
}
