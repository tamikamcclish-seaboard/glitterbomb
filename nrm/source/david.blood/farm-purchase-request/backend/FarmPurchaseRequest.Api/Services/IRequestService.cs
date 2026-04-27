using FarmPurchaseRequest.Api.Models;

namespace FarmPurchaseRequest.Api.Services;

public interface IRequestService
{
    Task<int> SubmitRequestAsync(string submitterId, string submitterName, string submitterEmail, List<RequestLineItemDto> items);
    Task<IEnumerable<PurchaseRequest>> GetAllRequestsAsync();
    Task<bool> MarkReceivedAsync(int id);
}
