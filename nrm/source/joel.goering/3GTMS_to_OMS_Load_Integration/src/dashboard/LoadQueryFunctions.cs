using System.Net;
using Microsoft.Azure.Cosmos;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;

namespace ThreeGtmsOms.Functions.Dashboard;

/// <summary>
/// GET /api/dashboard/loads?page=1&amp;pageSize=20
/// Returns paginated list of recently processed loads (operational path).
/// </summary>
public class LoadsListFunction
{
    private readonly CosmosClient _cosmos;
    private readonly ILogger<LoadsListFunction> _logger;

    private const string DbName = "ThreeGtmsTracking";
    private const string ProcessedLoadsContainer = "ProcessedLoads";

    public LoadsListFunction(CosmosClient cosmos, ILogger<LoadsListFunction> logger)
    {
        _cosmos = cosmos;
        _logger = logger;
    }

    [Function("LoadsList")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "dashboard/loads")] HttpRequestData req)
    {
        var qs = System.Web.HttpUtility.ParseQueryString(req.Url.Query);
        int page = int.TryParse(qs["page"], out var p) ? Math.Max(1, p) : 1;
        int pageSize = int.TryParse(qs["pageSize"], out var ps) ? Math.Clamp(ps, 1, 100) : 20;
        int offset = (page - 1) * pageSize;

        try
        {
            var container = _cosmos.GetContainer(DbName, ProcessedLoadsContainer);

            // Count total
            var countQuery = new QueryDefinition("SELECT VALUE COUNT(1) FROM c");
            var total = await ScalarInt(container, countQuery);

            // Fetch page
            var itemQuery = new QueryDefinition(
                $"SELECT * FROM c ORDER BY c._ts DESC OFFSET {offset} LIMIT {pageSize}");

            var items = new List<dynamic>();
            using var iter = container.GetItemQueryIterator<dynamic>(itemQuery);
            while (iter.HasMoreResults)
            {
                var batch = await iter.ReadNextAsync();
                items.AddRange(batch.Resource);
            }

            var response = req.CreateResponse(HttpStatusCode.OK);
            await response.WriteAsJsonAsync(new { items, total, page, pageSize });
            return response;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching loads list");
            return req.CreateResponse(HttpStatusCode.InternalServerError);
        }
    }

    private static async Task<int> ScalarInt(Container container, QueryDefinition query)
    {
        try
        {
            using var iter = container.GetItemQueryIterator<int>(query);
            if (iter.HasMoreResults)
            {
                var page = await iter.ReadNextAsync();
                return page.FirstOrDefault();
            }
        }
        catch { }
        return 0;
    }
}

/// <summary>
/// GET /api/dashboard/loads/{loadId}
/// Returns combined operational + analytics record for a specific load.
/// </summary>
public class LoadLookupFunction
{
    private readonly CosmosClient _cosmos;
    private readonly ILogger<LoadLookupFunction> _logger;

    private const string DbName = "ThreeGtmsTracking";
    private const string ProcessedLoadsContainer = "ProcessedLoads";
    private const string AnalyticsLogContainer = "AnalyticsLog";
    private const string ErrorLogContainer = "ErrorLog";

    public LoadLookupFunction(CosmosClient cosmos, ILogger<LoadLookupFunction> logger)
    {
        _cosmos = cosmos;
        _logger = logger;
    }

    [Function("LoadLookup")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "dashboard/loads/{loadId}")] HttpRequestData req,
        string loadId)
    {
        _logger.LogInformation("Load lookup for LoadId: {LoadId}", loadId);

        if (string.IsNullOrWhiteSpace(loadId))
            return req.CreateResponse(HttpStatusCode.BadRequest);

        try
        {
            // Query all three containers in parallel
            var opsTask = QuerySingleLoad(_cosmos.GetContainer(DbName, ProcessedLoadsContainer), loadId);
            var analyticsTask = QuerySingleLoad(_cosmos.GetContainer(DbName, AnalyticsLogContainer), loadId);
            var errorsTask = QueryErrors(_cosmos.GetContainer(DbName, ErrorLogContainer), loadId);

            await Task.WhenAll(opsTask, analyticsTask, errorsTask);

            var operational = await opsTask;
            var analytics = await analyticsTask;
            var errors = await errorsTask;

            // 404 only if truly no records anywhere
            if (operational == null && analytics == null && errors.Count == 0)
                return req.CreateResponse(HttpStatusCode.NotFound);

            var response = req.CreateResponse(HttpStatusCode.OK);
            await response.WriteAsJsonAsync(new
            {
                loadId,
                loadNumber = (operational as dynamic)?.loadNumber,
                operational,
                analytics,
                errors
            });
            return response;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error looking up load {LoadId}", loadId);
            return req.CreateResponse(HttpStatusCode.InternalServerError);
        }
    }

    private static async Task<dynamic?> QuerySingleLoad(Container container, string loadId)
    {
        try
        {
            var q = new QueryDefinition("SELECT TOP 1 * FROM c WHERE c.loadId = @loadId ORDER BY c._ts DESC")
                .WithParameter("@loadId", loadId);
            using var iter = container.GetItemQueryIterator<dynamic>(q);
            if (iter.HasMoreResults)
            {
                var page = await iter.ReadNextAsync();
                return page.FirstOrDefault();
            }
        }
        catch { }
        return null;
    }

    private static async Task<List<dynamic>> QueryErrors(Container container, string loadId)
    {
        var results = new List<dynamic>();
        try
        {
            var q = new QueryDefinition("SELECT * FROM c WHERE c.loadId = @loadId ORDER BY c._ts DESC")
                .WithParameter("@loadId", loadId);
            using var iter = container.GetItemQueryIterator<dynamic>(q);
            while (iter.HasMoreResults)
            {
                var page = await iter.ReadNextAsync();
                results.AddRange(page.Resource);
            }
        }
        catch { }
        return results;
    }
}

/// <summary>
/// GET /api/dashboard/errors?page=1&amp;pageSize=20
/// Returns paginated error log.
/// </summary>
public class ErrorsListFunction
{
    private readonly CosmosClient _cosmos;
    private readonly ILogger<ErrorsListFunction> _logger;

    private const string DbName = "ThreeGtmsTracking";
    private const string ErrorLogContainer = "ErrorLog";

    public ErrorsListFunction(CosmosClient cosmos, ILogger<ErrorsListFunction> logger)
    {
        _cosmos = cosmos;
        _logger = logger;
    }

    [Function("ErrorsList")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "dashboard/errors")] HttpRequestData req)
    {
        var qs = System.Web.HttpUtility.ParseQueryString(req.Url.Query);
        int page = int.TryParse(qs["page"], out var p) ? Math.Max(1, p) : 1;
        int pageSize = int.TryParse(qs["pageSize"], out var ps) ? Math.Clamp(ps, 1, 100) : 20;
        int offset = (page - 1) * pageSize;

        try
        {
            var container = _cosmos.GetContainer(DbName, ErrorLogContainer);

            var countQuery = new QueryDefinition("SELECT VALUE COUNT(1) FROM c");
            var total = await ScalarInt(container, countQuery);

            var itemQuery = new QueryDefinition(
                $"SELECT * FROM c ORDER BY c._ts DESC OFFSET {offset} LIMIT {pageSize}");

            var items = new List<dynamic>();
            using var iter = container.GetItemQueryIterator<dynamic>(itemQuery);
            while (iter.HasMoreResults)
            {
                var batch = await iter.ReadNextAsync();
                items.AddRange(batch.Resource);
            }

            var response = req.CreateResponse(HttpStatusCode.OK);
            await response.WriteAsJsonAsync(new { items, total, page, pageSize });
            return response;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching errors list");
            return req.CreateResponse(HttpStatusCode.InternalServerError);
        }
    }

    private static async Task<int> ScalarInt(Container container, QueryDefinition query)
    {
        try
        {
            using var iter = container.GetItemQueryIterator<int>(query);
            if (iter.HasMoreResults)
            {
                var page = await iter.ReadNextAsync();
                return page.FirstOrDefault();
            }
        }
        catch { }
        return 0;
    }
}
