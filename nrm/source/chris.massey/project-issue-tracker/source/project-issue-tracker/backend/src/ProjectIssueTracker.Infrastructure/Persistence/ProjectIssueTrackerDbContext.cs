using Microsoft.EntityFrameworkCore;
using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Infrastructure.Persistence;

public class ProjectIssueTrackerDbContext : DbContext
{
    public ProjectIssueTrackerDbContext(DbContextOptions<ProjectIssueTrackerDbContext> options)
        : base(options)
    {
    }

    public DbSet<Project> Projects => Set<Project>();
    public DbSet<Team> Teams => Set<Team>();
    public DbSet<ProjectTeam> ProjectTeams => Set<ProjectTeam>();
    public DbSet<ProjectMember> ProjectMembers => Set<ProjectMember>();
    public DbSet<ProjectRole> ProjectRoles => Set<ProjectRole>();
    public DbSet<ProjectMemberRole> ProjectMemberRoles => Set<ProjectMemberRole>();
    public DbSet<Milestone> Milestones => Set<Milestone>();
    public DbSet<Issue> Issues => Set<Issue>();
    public DbSet<IssueMilestone> IssueMilestones => Set<IssueMilestone>();
    public DbSet<IssueLink> IssueLinks => Set<IssueLink>();
    public DbSet<Attachment> Attachments => Set<Attachment>();
    public DbSet<IssueComment> IssueComments => Set<IssueComment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(InfrastructureAssemblyMarker).Assembly);
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        // SQLite has no native rowversion/timestamp type.
        // Generate a new random token for every Issue that is being added or modified
        // so each save produces a unique RowVersion for optimistic concurrency checks.
        foreach (var entry in ChangeTracker.Entries<Issue>()
            .Where(e => e.State is EntityState.Added or EntityState.Modified))
        {
            entry.Property(nameof(Issue.RowVersion)).CurrentValue = Guid.NewGuid().ToByteArray();
        }
        return base.SaveChangesAsync(cancellationToken);
    }
}