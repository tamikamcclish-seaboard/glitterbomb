using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;
using FreightRateAnalysis.Models.Dtos;
using FreightRateAnalysis.Services;

namespace FreightRateAnalysis.Api.Endpoints;

public static class AdminEndpoints
{
    public static void MapAdminEndpoints(this WebApplication app)
    {
        // ── Model Settings ──────────────────────────────────────────────────────
        app.MapGet("/api/admin/model-settings", async (ModelSettingsService svc) =>
            Results.Ok(await svc.GetAsync()))
            .WithSummary("Get model settings")
            .WithTags("Admin");

        app.MapPut("/api/admin/model-settings", async (
            ModelSettingsDto dto, ModelSettingsService svc) =>
        {
            if (dto.LaneDataWindowMonths < 1 || dto.LaneDataWindowMonths > 60)
                return Results.BadRequest("LaneDataWindowMonths must be between 1 and 60.");
            if (dto.MinimumLoadCount < 1 || dto.MinimumLoadCount > 20)
                return Results.BadRequest("MinimumLoadCount must be between 1 and 20.");
            if (dto.MinWeightLbs <= 0)
                return Results.BadRequest("MinWeightLbs must be positive.");
            if (dto.StdDevLimitLaneHistory <= 0 || dto.StdDevLimitCustomerHistory <= 0)
                return Results.BadRequest("Standard deviation limits must be positive.");
            if (dto.MarketAdjustmentFactor < -0.50 || dto.MarketAdjustmentFactor > 0.50)
                return Results.BadRequest("MarketAdjustmentFactor must be between -0.50 and 0.50.");
            if (dto.FullTlWeightMinLbs <= 0)
                return Results.BadRequest("FullTlWeightMinLbs must be positive.");
            if (string.IsNullOrWhiteSpace(dto.ScheduleExpression))
                return Results.BadRequest("ScheduleExpression is required.");
            await svc.SaveAsync(dto);
            return Results.NoContent();
        })
        .WithSummary("Save model settings")
        .WithTags("Admin");

        // ── Model Runs ──────────────────────────────────────────────────────────
        app.MapGet("/api/admin/model-runs", async (IModelRunRepository repo) =>
        {
            var runs = await repo.GetHistoryAsync();
            return Results.Ok(runs.OrderByDescending(r => r.StartedAt).Select(r => new
            {
                r.RunId,
                RunDate      = r.StartedAt,
                r.TriggeredBy,
                Status       = r.Status.ToString(),
                r.DurationSeconds,
                DownloadToken = r.Status == ModelRunStatus.Complete ? $"token-{r.RunId}" : null
            }));
        })
        .WithSummary("List model runs")
        .WithTags("Admin");

        app.MapPost("/api/admin/model-runs", async (IModelRunRepository repo) =>
        {
            var runId = Guid.NewGuid().ToString("N")[..8];
            var newRun = new ModelRunHistory(
                RunId:           runId,
                TriggeredBy:     "Manual",
                StartedAt:       DateTime.UtcNow,
                CompletedAt:     DateTime.UtcNow.AddSeconds(135),
                Status:          ModelRunStatus.Complete,
                DurationSeconds: 135);
            await repo.CreateRunAsync(newRun);
            return Results.Ok(new { runId });
        })
        .WithSummary("Trigger model run")
        .WithTags("Admin");

        // ── Schedule ────────────────────────────────────────────────────────────
        app.MapGet("/api/admin/schedule", async (IModelSettingsRepository repo) =>
        {
            var s = await repo.GetTypedSettingsAsync();
            return Results.Ok(new
            {
                AutoRunEnabled     = s?.AutoRunEnabled     ?? false,
                ScheduleExpression = s?.ScheduleExpression ?? "0 2 * * 1"
            });
        })
        .WithSummary("Get schedule config")
        .WithTags("Admin");

        app.MapPut("/api/admin/schedule", async (
            [Microsoft.AspNetCore.Mvc.FromBody] ScheduleConfigDto dto,
            ModelSettingsService svc) =>
        {
            var current = await svc.GetAsync();
            await svc.SaveAsync(current with
            {
                AutoRunEnabled     = dto.AutoRunEnabled,
                ScheduleExpression = dto.ScheduleExpression
            });
            return Results.NoContent();
        })
        .WithSummary("Save schedule config")
        .WithTags("Admin");

        // ── Model Run Results Download ───────────────────────────────────────────
        app.MapGet("/api/admin/model-runs/{runId}/results/download", (string runId) =>
        {
            // Phase 1 mock: return hardcoded CSV
            var csv = "CustomerNumber,OriginLocationId,Rate\n" +
                      "10001,360,11.2500\n10001,960,8.2500\n10001,440,9.3200\n" +
                      "10002,360,22.4000\n10002,960,16.4000\n";
            return Results.File(System.Text.Encoding.UTF8.GetBytes(csv),
                "text/csv", $"model-run-{runId}.csv");
        })
        .WithSummary("Download model run results as CSV")
        .WithTags("Admin");

        // ── Users ────────────────────────────────────────────────────────────────
        app.MapGet("/api/admin/users", async (IUserRepository repo) =>
            Results.Ok(await repo.GetAllAsync()))
            .WithSummary("List admin users")
            .WithTags("Admin");

        app.MapGet("/api/admin/users/search", async (string q, IUserRepository repo) =>
        {
            if (string.IsNullOrWhiteSpace(q)) return Results.Ok(Array.Empty<AppUser>());
            var results = await repo.SearchAsync(q);
            return Results.Ok(results);
        })
        .WithSummary("Search users")
        .WithTags("Admin");

        app.MapPost("/api/admin/users", async (
            [Microsoft.AspNetCore.Mvc.FromBody] AddUserRequestDto dto,
            IUserRepository repo) =>
        {
            var user = await repo.AddAsync(dto.UserId);
            if (user == null) return Results.NotFound("User not found in directory.");
            return Results.Ok(user);
        })
        .WithSummary("Add user to admin group")
        .WithTags("Admin");

        app.MapDelete("/api/admin/users/{userId}", async (
            string userId,
            IUserRepository repo,
            Microsoft.AspNetCore.Http.HttpContext ctx) =>
        {
            var currentUserId = ctx.Request.Headers["X-MS-CLIENT-PRINCIPAL-ID"]
                .FirstOrDefault() ?? "user-001";
            if (userId == currentUserId)
                return Results.BadRequest("You cannot remove yourself.");

            var current = await repo.GetAllAsync();
            if (current.Count(u => u.IsAdmin) <= 1)
                return Results.BadRequest("Cannot remove the last admin.");

            await repo.RemoveAsync(userId);
            return Results.NoContent();
        })
        .WithSummary("Remove user from admin group")
        .WithTags("Admin");

        // ── Lumper Customers ─────────────────────────────────────────────────────
        app.MapGet("/api/admin/lumper-customers", async (
            ILumperRepository repo,
            ICustomerRepository customerRepo) =>
        {
            var lumpers = (await repo.GetAllAsync()).ToList();
            var parents  = lumpers.Where(l => l.Level == LumperLevel.Parent).ToList();
            var shipTos  = lumpers.Where(l => l.Level == LumperLevel.ShipTo).ToList();
            var parentNumbers = new HashSet<string>(parents.Select(p => p.CustomerNumber));

            var result = new List<object>();

            foreach (var p in parents)
            {
                var customer = await customerRepo.GetByNumberAsync(p.CustomerNumber);
                var children = shipTos.Where(s => s.ParentCustomerNumber == p.CustomerNumber).ToList();
                var childDtos = new List<object>();
                foreach (var c in children)
                {
                    var cc = await customerRepo.GetByNumberAsync(c.CustomerNumber);
                    childDtos.Add(new
                    {
                        c.CustomerNumber,
                        CustomerName       = cc?.CustomerName ?? c.CustomerNumber,
                        Level              = "ShipTo",
                        c.ParentCustomerNumber
                    });
                }
                result.Add(new
                {
                    p.CustomerNumber,
                    CustomerName = customer?.CustomerName ?? p.CustomerNumber,
                    Level        = "Parent",
                    ChildShipTos = childDtos
                });
            }

            foreach (var s in shipTos.Where(
                s => s.ParentCustomerNumber == null || !parentNumbers.Contains(s.ParentCustomerNumber)))
            {
                var customer = await customerRepo.GetByNumberAsync(s.CustomerNumber);
                result.Add(new
                {
                    s.CustomerNumber,
                    CustomerName       = customer?.CustomerName ?? s.CustomerNumber,
                    Level              = "ShipTo",
                    s.ParentCustomerNumber
                });
            }

            return Results.Ok(result);
        })
        .WithSummary("List lumper customers")
        .WithTags("Admin");

        app.MapPost("/api/admin/lumper-customers", async (
            [Microsoft.AspNetCore.Mvc.FromBody] AddLumperRequestDto dto,
            ILumperRepository lumperRepo,
            ICustomerRepository customerRepo) =>
        {
            var customer = await customerRepo.GetByNumberAsync(dto.CustomerNumber);
            if (customer == null) return Results.NotFound("Customer not found.");

            string? coverageWarning = null;
            if (dto.Level == "ShipTo" && customer.ParentCustomerNumber != null)
            {
                var lumpers = await lumperRepo.GetAllAsync();
                var parentOnList = lumpers.Any(l =>
                    l.CustomerNumber == customer.ParentCustomerNumber &&
                    l.Level == LumperLevel.Parent);
                if (parentOnList)
                    coverageWarning = $"Parent {customer.ParentCustomerNumber} already covers this ship-to.";
            }

            var newLumper = new LumperCustomer(
                CustomerNumber:       dto.CustomerNumber,
                Level:                dto.Level == "Parent" ? LumperLevel.Parent : LumperLevel.ShipTo,
                AddedBy:              "admin",
                AddedAt:              DateTime.UtcNow,
                ParentCustomerNumber: customer.ParentCustomerNumber);
            await lumperRepo.AddAsync(newLumper);

            return Results.Ok(new
            {
                dto.CustomerNumber,
                customer.CustomerName,
                dto.Level,
                customer.ParentCustomerNumber,
                CoverageWarning = coverageWarning
            });
        })
        .WithSummary("Add lumper customer")
        .WithTags("Admin");

        app.MapDelete("/api/admin/lumper-customers/{customerNumber}", async (
            string customerNumber,
            ILumperRepository repo) =>
        {
            await repo.RemoveAsync(customerNumber);
            return Results.NoContent();
        })
        .WithSummary("Remove lumper customer")
        .WithTags("Admin");
    }
}

// DTOs used only by admin endpoints
public record ScheduleConfigDto(bool AutoRunEnabled, string ScheduleExpression);
public record AddUserRequestDto(string UserId);
public record AddLumperRequestDto(string CustomerNumber, string Level);
