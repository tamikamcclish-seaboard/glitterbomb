using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models.Dtos;
using FreightRateAnalysis.Services;
using Microsoft.AspNetCore.Mvc;

namespace FreightRateAnalysis.Api.Endpoints;

public static class RateLookupEndpoints
{
    public static void MapRateLookupEndpoints(this WebApplication app)
    {
        // GET /api/customers/{customerNumber}
        app.MapGet("/api/customers/{customerNumber}", async (
            string customerNumber,
            ICustomerRepository customerRepo) =>
        {
            var customer = await customerRepo.GetByNumberAsync(customerNumber);
            if (customer == null) return Results.NotFound();
            return Results.Ok(new CustomerDto(customer.CustomerNumber, customer.CustomerName, customer.ParentCustomerNumber));
        })
        .WithName("GetCustomer")
        .WithTags("RateLookup")
        .WithSummary("Get customer by customer number");

        // GET /api/customers/{customerNumber}/summary
        app.MapGet("/api/customers/{customerNumber}/summary", async (
            string customerNumber,
            ICustomerRepository customerRepo) =>
        {
            var summary = await customerRepo.GetHistorySummaryAsync(customerNumber);
            if (summary == null) return Results.NotFound();
            return Results.Ok(new CustomerHistorySummaryDto(
                summary.CustomerNumber,
                summary.CustomerName,
                summary.AvgWeightLbs,
                summary.TotalLoadCount,
                summary.TotalAccessorialCharges));
        })
        .WithName("GetCustomerSummary")
        .WithTags("RateLookup")
        .WithSummary("Get customer history summary (avg weight, load count, total ACC)");

        // GET /api/customers/{customerNumber}/weight-history
        app.MapGet("/api/customers/{customerNumber}/weight-history", async (
            string customerNumber,
            ICustomerRepository customerRepo) =>
        {
            var windows = await customerRepo.GetWeightHistoryAsync(customerNumber);
            var dtos = windows.Select(w => new WeightHistoryWindowDto(
                w.DaysBack, w.AvgWeightLbs, w.MinWeightLbs, w.MaxWeightLbs, w.LoadCount));
            return Results.Ok(dtos);
        })
        .WithName("GetWeightHistory")
        .WithTags("RateLookup")
        .WithSummary("Get weight statistics by rolling time window (13/26/39/52 weeks)");

        // GET /api/customers/{customerNumber}/shipment-history
        app.MapGet("/api/customers/{customerNumber}/shipment-history", async (
            string customerNumber,
            ICustomerRepository customerRepo) =>
        {
            var shipments = await customerRepo.GetShipmentHistoryAsync(customerNumber);
            var dtos = shipments.Select(s => new ShipmentRecordDto(
                s.ShipmentNumber, s.Date, s.Origin, s.WeightLbs, s.RatePerCwt));
            return Results.Ok(dtos);
        })
        .WithName("GetShipmentHistory")
        .WithTags("RateLookup")
        .WithSummary("Get individual shipment records for the customer");

        // GET /api/customers/{customerNumber}/rate-card
        app.MapGet("/api/customers/{customerNumber}/rate-card", async (
            string customerNumber,
            RateCardService rateCardService) =>
        {
            var card = await rateCardService.GetRateCardAsync(customerNumber);
            if (card == null) return Results.NotFound();
            return Results.Ok(card);
        })
        .WithName("GetRateCard")
        .WithTags("RateLookup")
        .WithSummary("Get computed rate card for a customer (LH, FSC, ACC, SOC, M per origin)");

        // POST /api/rate-card/recalculate
        app.MapPost("/api/rate-card/recalculate", async (
            [FromBody] RecalculateRequestDto request,
            RateCardService rateCardService) =>
        {
            if (request.OverrideWeightLbs <= 0)
                return Results.BadRequest("Weight must be positive.");

            var result = await rateCardService.RecalculateAsync(request.CustomerNumber, request.OverrideWeightLbs);
            if (result == null) return Results.NotFound();
            return Results.Ok(result);
        })
        .WithName("RecalculateRateCard")
        .WithTags("RateLookup")
        .WithSummary("Recalculate rate card with an override weight (M and SOC only updated)");
    }
}
