namespace IvantiDashboard.Functions.Tests.Functions;

using System.Net;
using IvantiDashboard.Functions.Functions;
using IvantiDashboard.Functions.Models;
using IvantiDashboard.Functions.Services;
using Moq;

public class GetRefreshStatusFunctionTests
{
    private readonly Mock<IBlobCacheService> _cacheServiceMock = new();
    private readonly GetRefreshStatusFunction _sut;

    public GetRefreshStatusFunctionTests()
    {
        _sut = new GetRefreshStatusFunction(_cacheServiceMock.Object);
    }

    [Fact]
    public async Task Run_Returns200WithRefreshStatus_WhenStatusExists()
    {
        // Arrange
        var status = new RefreshStatus
        {
            LastRefresh = DateTimeOffset.UtcNow,
            Status = "success",
            NextScheduled = "2026-04-18T11:00:00.0000000+00:00"
        };
        _cacheServiceMock.Setup(c => c.ReadRefreshStatusAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(status);

        var context = FunctionTestHelpers.CreateMockContext();
        var request = FunctionTestHelpers.CreateMockHttpRequest(context.Object);

        // Act
        var result = await _sut.Run(request, CancellationToken.None);

        // Assert
        Assert.Equal(HttpStatusCode.OK, result.StatusCode);
        _cacheServiceMock.Verify(c => c.ReadRefreshStatusAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Run_Returns200WithDefaults_WhenNoRefreshHasOccurred()
    {
        // Arrange
        _cacheServiceMock.Setup(c => c.ReadRefreshStatusAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync((RefreshStatus?)null);

        var context = FunctionTestHelpers.CreateMockContext();
        var request = FunctionTestHelpers.CreateMockHttpRequest(context.Object);

        // Act
        var result = await _sut.Run(request, CancellationToken.None);

        // Assert
        Assert.Equal(HttpStatusCode.OK, result.StatusCode);
    }
}
