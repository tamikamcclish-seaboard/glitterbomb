namespace IvantiDashboard.Functions.Tests.Functions;

using System.Net;
using IvantiDashboard.Functions.Functions;
using IvantiDashboard.Functions.Models;
using IvantiDashboard.Functions.Services;
using Microsoft.Extensions.Logging;
using Moq;

public class RefreshNowFunctionTests
{
    private readonly Mock<IIvantiApiClient> _ivantiClientMock = new();
    private readonly Mock<IBlobCacheService> _cacheServiceMock = new();
    private readonly Mock<ILogger<RefreshNowFunction>> _loggerMock = new();
    private readonly RefreshNowFunction _sut;

    public RefreshNowFunctionTests()
    {
        _sut = new RefreshNowFunction(
            _ivantiClientMock.Object,
            _cacheServiceMock.Object,
            _loggerMock.Object);
    }

    [Fact]
    public async Task Run_CallsBothEndpointsWritesCacheAndReturns200_OnSuccess()
    {
        // Arrange
        var incidents = new List<Incident> { new() { TicketId = "INC-001", Title = "Outage" } };
        var problems = new List<Problem> { new() { TicketId = "PRB-001", Title = "Slowness" } };

        _ivantiClientMock.Setup(c => c.GetSev1IncidentsAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(incidents);
        _ivantiClientMock.Setup(c => c.GetProblemsAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(problems);

        var context = FunctionTestHelpers.CreateMockContext();
        var request = FunctionTestHelpers.CreateMockHttpRequest(context.Object);

        // Act
        var result = await _sut.Run(request, CancellationToken.None);

        // Assert
        Assert.Equal(HttpStatusCode.OK, result.StatusCode);
        _ivantiClientMock.Verify(c => c.GetSev1IncidentsAsync(It.IsAny<CancellationToken>()), Times.Once);
        _ivantiClientMock.Verify(c => c.GetProblemsAsync(It.IsAny<CancellationToken>()), Times.Once);
        _cacheServiceMock.Verify(c => c.WriteDashboardDataAsync(
            It.Is<DashboardData>(d => d.Incidents.Count == 1 && d.Problems.Count == 1),
            It.IsAny<CancellationToken>()), Times.Once);
        _cacheServiceMock.Verify(c => c.WriteRefreshStatusAsync(
            It.Is<RefreshStatus>(s => s.Status == "success"),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Run_Returns502_WhenIvantiApiFails()
    {
        // Arrange
        _ivantiClientMock.Setup(c => c.GetSev1IncidentsAsync(It.IsAny<CancellationToken>()))
            .ThrowsAsync(new HttpRequestException("API unavailable"));

        var context = FunctionTestHelpers.CreateMockContext();
        var request = FunctionTestHelpers.CreateMockHttpRequest(context.Object);

        // Act
        var result = await _sut.Run(request, CancellationToken.None);

        // Assert
        Assert.Equal(HttpStatusCode.BadGateway, result.StatusCode);
    }

    [Fact]
    public async Task Run_DoesNotWriteCache_WhenIvantiApiFails()
    {
        // Arrange
        _ivantiClientMock.Setup(c => c.GetSev1IncidentsAsync(It.IsAny<CancellationToken>()))
            .ThrowsAsync(new HttpRequestException("API unavailable"));

        var context = FunctionTestHelpers.CreateMockContext();
        var request = FunctionTestHelpers.CreateMockHttpRequest(context.Object);

        // Act
        await _sut.Run(request, CancellationToken.None);

        // Assert — WriteDashboardDataAsync should NOT be called when API fails
        _cacheServiceMock.Verify(c => c.WriteDashboardDataAsync(
            It.IsAny<DashboardData>(), It.IsAny<CancellationToken>()), Times.Never);
    }
}
