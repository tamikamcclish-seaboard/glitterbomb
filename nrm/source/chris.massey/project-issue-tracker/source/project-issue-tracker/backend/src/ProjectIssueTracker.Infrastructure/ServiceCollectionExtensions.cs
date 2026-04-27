using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Services;
using ProjectIssueTracker.Core.Session;
using ProjectIssueTracker.Core.Users;
using ProjectIssueTracker.Infrastructure.Attachments;
using ProjectIssueTracker.Infrastructure.Persistence;
using ProjectIssueTracker.Infrastructure.Persistence.Repositories;
using ProjectIssueTracker.Infrastructure.Session;
using ProjectIssueTracker.Infrastructure.Users;

namespace ProjectIssueTracker.Infrastructure;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddInfrastructureServices(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        // DbContext
        var env = configuration["ASPNETCORE_ENVIRONMENT"] ?? "Production";
        if (env == "Development")
        {
            services.AddDbContext<ProjectIssueTrackerDbContext>(options =>
                options.UseSqlite(configuration.GetConnectionString("DefaultConnection")));
        }
        else
        {
            services.AddDbContext<ProjectIssueTrackerDbContext>(options =>
                options.UseSqlServer(configuration.GetConnectionString("DefaultConnection")));
        }

        // LDAP user search
        services.Configure<LdapOptions>(configuration.GetSection(LdapOptions.SectionName));
        services.AddScoped<IUserSearchService, LdapUserSearchService>();

        // Session
        services.AddSingleton<ISessionStore, MemoryCacheSessionStore>();
        services.AddScoped<ISessionContext, SessionService>();
        services.AddScoped<SessionService>(); // also registered as concrete type for SetActiveRoleAsync access

        // Attachments
        services.Configure<LocalAttachmentOptions>(configuration.GetSection(LocalAttachmentOptions.SectionName));
        services.AddScoped<IAttachmentService, LocalFileAttachmentService>();

        // Repositories
        services.AddScoped<IProjectRepository, ProjectRepository>();
        services.AddScoped<IIssueRepository, IssueRepository>();
        services.AddScoped<IMilestoneRepository, MilestoneRepository>();
        services.AddScoped<IProjectMemberRepository, ProjectMemberRepository>();
        services.AddScoped<IAttachmentRepository, AttachmentRepository>();
        services.AddScoped<IIssueCommentRepository, IssueCommentRepository>();
        services.AddScoped<IIssueLinkRepository, IssueLinkRepository>();
        services.AddScoped<ITeamRepository, TeamRepository>();
        services.AddScoped<IProjectRoleRepository, ProjectRoleRepository>();

        return services;
    }
}
