using Microsoft.Extensions.Logging;

namespace Award.Api.Services;

/// <summary>
/// Stub ADP client for local development.  
/// Returns empty set — will be replaced with real API or SFTP client.
/// </summary>
public class StubAdpClient : IAdpClient
{
    private readonly ILogger<StubAdpClient> _logger;

    public StubAdpClient(ILogger<StubAdpClient> logger)
    {
        _logger = logger;
    }

    public Task<IReadOnlyList<AdpEmployeeRecord>> GetEmployeesAsync()
    {
        _logger.LogWarning("Using stub ADP client — no real ADP connection configured");
        return Task.FromResult<IReadOnlyList<AdpEmployeeRecord>>(Array.Empty<AdpEmployeeRecord>());
    }
}
