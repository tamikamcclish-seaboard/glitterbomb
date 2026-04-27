using Microsoft.Extensions.DependencyInjection;
using ProjectIssueTracker.Core.Services;

namespace ProjectIssueTracker.Core;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddCoreServices(this IServiceCollection services)
    {
        services.AddScoped<ProjectService>();
        services.AddScoped<TeamService>();
        services.AddScoped<ProjectRoleService>();
        services.AddScoped<MemberService>();
        services.AddScoped<IssueService>();
        services.AddScoped<CommentService>();
        services.AddScoped<IssueLinkService>();
        services.AddScoped<MilestoneService>();
        services.AddScoped<ReportService>();
        return services;
    }
}
