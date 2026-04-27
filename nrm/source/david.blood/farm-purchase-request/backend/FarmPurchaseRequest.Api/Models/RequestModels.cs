namespace FarmPurchaseRequest.Api.Models;

public class SubmitRequestDto
{
    public List<RequestLineItemDto> Items { get; set; } = new();
}

public class RequestLineItemDto
{
    public int ItemId { get; set; }
    public int Quantity { get; set; }
}

public class PurchaseRequest
{
    public int Id { get; set; }
    public string SubmitterId { get; set; } = "";
    public string SubmitterName { get; set; } = "";
    public string SubmitterEmail { get; set; } = "";
    public string Status { get; set; } = "pending";
    public DateTime SubmittedAt { get; set; }
    public DateTime? ReceivedAt { get; set; }
    public List<RequestLineItemDetail> LineItems { get; set; } = new();
}

public class RequestLineItemDetail
{
    public int Id { get; set; }
    public int RequestId { get; set; }
    public int ItemId { get; set; }
    public string ItemName { get; set; } = "";
    public int Quantity { get; set; }
}
