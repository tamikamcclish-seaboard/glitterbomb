using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Award.Api.Data;
using Award.Api.Models;
using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace Award.Api.Tests.Integration;

public class EmployeesControllerTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;
    private readonly WebApplicationFactory<Program> _factory;

    public EmployeesControllerTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
        _client = factory.CreateClient();

        // Simulate SWA auth header for HRAdmin
        var principal = CreateSwaAuthHeader("hr-admin@seaboardfoods.com", "HRAdmin");
        _client.DefaultRequestHeaders.Add("X-MS-CLIENT-PRINCIPAL", principal);
    }

    private static string CreateSwaAuthHeader(string email, params string[] roles)
    {
        var principal = new
        {
            identityProvider = "aad",
            userId = Guid.NewGuid().ToString(),
            userDetails = email,
            userRoles = roles.Concat(new[] { "authenticated" }).ToArray(),
            claims = new[]
            {
                new { typ = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress", val = email },
                new { typ = "name", val = email.Split('@')[0] }
            }
        };

        var json = JsonSerializer.Serialize(principal);
        return Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(json));
    }

    [Fact]
    public async Task GetEmployees_ReturnsOk()
    {
        // Seed test data
        SeedTestEmployee();

        var response = await _client.GetAsync("/api/employees");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var content = await response.Content.ReadAsStringAsync();
        content.Should().Contain("items");
        content.Should().Contain("totalCount");
    }

    [Fact]
    public async Task GetEmployees_Unauthorized_WithoutAuthHeader()
    {
        var unauthClient = _factory.CreateClient();

        var response = await unauthClient.GetAsync("/api/employees");

        response.StatusCode.Should().BeOneOf(HttpStatusCode.Unauthorized, HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task GetEmployee_ReturnsNotFound_ForMissingId()
    {
        var response = await _client.GetAsync("/api/employees/99999");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetSyncStatus_ReturnsOk()
    {
        var response = await _client.GetAsync("/api/employees/sync/status");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var content = await response.Content.ReadAsStringAsync();
        content.Should().Contain("status");
    }

    [Fact]
    public async Task TriggerSync_ReturnsOk()
    {
        var response = await _client.PostAsync("/api/employees/sync", null);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var content = await response.Content.ReadAsStringAsync();
        content.Should().Contain("status");
    }

    [Fact]
    public async Task GetEmployees_ManagerRole_Forbidden()
    {
        var managerClient = _factory.CreateClient();
        var principal = CreateSwaAuthHeader("manager@seaboardfoods.com", "Manager");
        managerClient.DefaultRequestHeaders.Add("X-MS-CLIENT-PRINCIPAL", principal);

        var response = await managerClient.GetAsync("/api/employees");

        response.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    private void SeedTestEmployee()
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AwardDbContext>();
        if (!db.Employees.Any(e => e.AdpEmployeeId == "INTTEST001"))
        {
            db.Employees.Add(new Employee
            {
                AdpEmployeeId = "INTTEST001",
                FileNumber = "FT001",
                FirstName = "Test",
                LastName = "User",
                Email = "test@seaboardfoods.com",
                CostCenter = "KC",
                PayGroup = "Salaried",
                HasCompanyEmail = true,
                IsActive = true,
                BirthDate = new DateTime(1990, 1, 1),
                HireDate = new DateTime(2020, 1, 1)
            });
            db.SaveChanges();
        }
    }
}
