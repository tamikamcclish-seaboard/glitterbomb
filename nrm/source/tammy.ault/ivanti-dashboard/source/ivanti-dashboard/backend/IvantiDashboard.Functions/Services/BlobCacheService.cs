namespace IvantiDashboard.Functions.Services;

using System.Text.Json;
using Azure;
using Azure.Storage.Blobs;
using IvantiDashboard.Functions.Models;

public class BlobCacheService : IBlobCacheService
{
    private const string ContainerName = "ivanti-dashboard-cache";
    private const string DashboardDataBlob = "dashboard-data.json";
    private const string RefreshStatusBlob = "refresh-status.json";

    private readonly BlobContainerClient _containerClient;
    private bool _containerEnsured;

    public BlobCacheService(string connectionString)
    {
        var serviceClient = new BlobServiceClient(connectionString);
        _containerClient = serviceClient.GetBlobContainerClient(ContainerName);
    }

    internal BlobCacheService(BlobContainerClient containerClient)
    {
        _containerClient = containerClient;
    }

    public async Task<DashboardData?> ReadDashboardDataAsync(CancellationToken ct = default)
    {
        return await ReadBlobAsync<DashboardData>(DashboardDataBlob, ct);
    }

    public async Task WriteDashboardDataAsync(DashboardData data, CancellationToken ct = default)
    {
        await WriteBlobAsync(DashboardDataBlob, data, ct);
    }

    public async Task<RefreshStatus?> ReadRefreshStatusAsync(CancellationToken ct = default)
    {
        return await ReadBlobAsync<RefreshStatus>(RefreshStatusBlob, ct);
    }

    public async Task WriteRefreshStatusAsync(RefreshStatus status, CancellationToken ct = default)
    {
        await WriteBlobAsync(RefreshStatusBlob, status, ct);
    }

    private async Task<T?> ReadBlobAsync<T>(string blobName, CancellationToken ct) where T : class
    {
        await EnsureContainerAsync(ct);

        try
        {
            var blobClient = _containerClient.GetBlobClient(blobName);
            var response = await blobClient.DownloadContentAsync(ct);
            return response.Value.Content.ToObjectFromJson<T>();
        }
        catch (RequestFailedException ex) when (ex.Status == 404)
        {
            return null;
        }
    }

    private async Task WriteBlobAsync<T>(string blobName, T data, CancellationToken ct)
    {
        await EnsureContainerAsync(ct);

        var blobClient = _containerClient.GetBlobClient(blobName);
        var json = JsonSerializer.Serialize(data);
        await blobClient.UploadAsync(BinaryData.FromString(json), overwrite: true, cancellationToken: ct);
    }

    private async Task EnsureContainerAsync(CancellationToken ct)
    {
        if (_containerEnsured) return;

        await _containerClient.CreateIfNotExistsAsync(cancellationToken: ct);
        _containerEnsured = true;
    }
}
