using Dapper;
using Microsoft.Data.SqlClient;
using FarmPurchaseRequest.Api.Models;

namespace FarmPurchaseRequest.Api.Services;

public class RequestService : IRequestService
{
    private readonly string _connectionString;

    public RequestService(string connectionString)
    {
        _connectionString = connectionString;
    }

    public async Task<int> SubmitRequestAsync(string submitterId, string submitterName, string submitterEmail, List<RequestLineItemDto> items)
    {
        using var conn = new SqlConnection(_connectionString);
        await conn.OpenAsync();
        using var tx = conn.BeginTransaction();

        try
        {
            // Insert the purchase request
            var requestId = await conn.QuerySingleAsync<int>("""
                INSERT INTO PurchaseRequests (SubmitterId, SubmitterName, SubmitterEmail)
                OUTPUT INSERTED.Id
                VALUES (@SubmitterId, @SubmitterName, @SubmitterEmail)
                """,
                new { SubmitterId = submitterId, SubmitterName = submitterName, SubmitterEmail = submitterEmail },
                tx);

            // Insert line items ΓÇö resolve item names from catalog
            foreach (var lineItem in items)
            {
                var itemName = await conn.QuerySingleOrDefaultAsync<string>(
                    "SELECT Name FROM CatalogItems WHERE Id = @ItemId",
                    new { lineItem.ItemId },
                    tx) ?? "Unknown Item";

                await conn.ExecuteAsync("""
                    INSERT INTO RequestLineItems (RequestId, ItemId, ItemName, Quantity)
                    VALUES (@RequestId, @ItemId, @ItemName, @Quantity)
                    """,
                    new { RequestId = requestId, lineItem.ItemId, ItemName = itemName, lineItem.Quantity },
                    tx);
            }

            tx.Commit();
            return requestId;
        }
        catch
        {
            tx.Rollback();
            throw;
        }
    }

    public async Task<IEnumerable<PurchaseRequest>> GetAllRequestsAsync()
    {
        using var conn = new SqlConnection(_connectionString);

        var requests = (await conn.QueryAsync<PurchaseRequest>("""
            SELECT Id, SubmitterId, SubmitterName, SubmitterEmail, Status, SubmittedAt, ReceivedAt
            FROM PurchaseRequests
            ORDER BY SubmittedAt DESC
            """)).ToList();

        if (requests.Count == 0) return requests;

        var lineItems = (await conn.QueryAsync<RequestLineItemDetail>("""
            SELECT Id, RequestId, ItemId, ItemName, Quantity
            FROM RequestLineItems
            WHERE RequestId IN @Ids
            """, new { Ids = requests.Select(r => r.Id).ToArray() })).ToList();

        foreach (var req in requests)
        {
            req.LineItems = lineItems.Where(li => li.RequestId == req.Id).ToList();
        }

        return requests;
    }

    public async Task<bool> MarkReceivedAsync(int id)
    {
        using var conn = new SqlConnection(_connectionString);
        var rows = await conn.ExecuteAsync("""
            UPDATE PurchaseRequests
            SET Status = 'received', ReceivedAt = GETUTCDATE()
            WHERE Id = @Id AND Status = 'pending'
            """, new { Id = id });

        return rows > 0;
    }
}
