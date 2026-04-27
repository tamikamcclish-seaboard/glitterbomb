namespace IvantiDashboard.Functions.Services;

using Azure.Identity;
using Azure.Security.KeyVault.Secrets;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

public class IvantiCredentialService
{
    private const string SecretName = "ivanti-api-key";

    private readonly string? _vaultUri;
    private readonly string? _fallbackApiKey;
    private readonly ILogger<IvantiCredentialService> _logger;
    private string? _cachedApiKey;

    public IvantiCredentialService(IConfiguration configuration, ILogger<IvantiCredentialService> logger)
    {
        _vaultUri = configuration["KeyVault:VaultUri"];
        _fallbackApiKey = configuration["Ivanti:ApiKey"];
        _logger = logger;
    }

    public async Task<string> GetApiKeyAsync()
    {
        if (_cachedApiKey is not null)
        {
            return _cachedApiKey;
        }

        if (!string.IsNullOrEmpty(_vaultUri))
        {
            try
            {
                var client = new SecretClient(new Uri(_vaultUri), new DefaultAzureCredential());
                var secret = await client.GetSecretAsync(SecretName);
                _cachedApiKey = secret.Value.Value;
                _logger.LogInformation("Ivanti API key retrieved from Key Vault.");
                return _cachedApiKey;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to retrieve Ivanti API key from Key Vault. Falling back to configuration.");
            }
        }

        if (!string.IsNullOrEmpty(_fallbackApiKey))
        {
            _cachedApiKey = _fallbackApiKey;
            _logger.LogInformation("Using Ivanti API key from local configuration.");
            return _cachedApiKey;
        }

        throw new InvalidOperationException(
            "Ivanti API key is not available. Configure KeyVault:VaultUri or Ivanti:ApiKey in application settings.");
    }
}
