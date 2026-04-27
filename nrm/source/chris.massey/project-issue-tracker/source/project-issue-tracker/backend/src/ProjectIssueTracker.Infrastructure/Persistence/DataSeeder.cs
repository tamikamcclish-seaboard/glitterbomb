using Microsoft.EntityFrameworkCore;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;

namespace ProjectIssueTracker.Infrastructure.Persistence;

public static class DataSeeder
{
    public static async Task SeedAsync(ProjectIssueTrackerDbContext db)
    {
        if (db.Projects.Any()) return;

        const string admin = "chris.massey@seaboardfoods.com";
        var now = DateTime.UtcNow;
        var joinDate = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

        // ─── 1. Project Roles ───────────────────────────────────────────────
        var rolePM   = new ProjectRole { Name = "Project Manager",  IsActive = true, CreatedByUpn = admin, CreatedDate = now };
        var roleBA   = new ProjectRole { Name = "Business Analyst", IsActive = true, CreatedByUpn = admin, CreatedDate = now };
        var roleDev  = new ProjectRole { Name = "Developer",        IsActive = true, CreatedByUpn = admin, CreatedDate = now };
        var roleDA   = new ProjectRole { Name = "Data Architect",   IsActive = true, CreatedByUpn = admin, CreatedDate = now };
        db.ProjectRoles.AddRange(rolePM, roleBA, roleDev, roleDA);
        await db.SaveChangesAsync();

        // ─── 2. Teams ────────────────────────────────────────────────────────
        var teamDataEng  = new Team { Name = "Data Engineering Team", IsActive = true, CreatedByUpn = admin, CreatedDate = now };
        var teamFinance  = new Team { Name = "Finance IT Team",       IsActive = true, CreatedByUpn = admin, CreatedDate = now };
        var teamInfra    = new Team { Name = "Infrastructure Team",   IsActive = true, CreatedByUpn = admin, CreatedDate = now };
        db.Teams.AddRange(teamDataEng, teamFinance, teamInfra);
        await db.SaveChangesAsync();

        // ─── 3. Projects ─────────────────────────────────────────────────────
        var projectWeb = new Project
        {
            ProjectCode      = "WEB",
            Name             = "Website Redesign",
            Description      = "Full redesign of the corporate website with updated branding, improved UX, and mobile-first responsive layout.",
            Status           = ProjectStatus.Active,
            StartDate        = new DateTime(2026, 1, 15, 0, 0, 0, DateTimeKind.Utc),
            TargetEndDate    = new DateTime(2026, 9, 30, 0, 0, 0, DateTimeKind.Utc),
            ProjectManagerUpn = admin,
            CreatedByUpn     = admin,
            CreatedDate      = new DateTime(2026, 1, 10, 0, 0, 0, DateTimeKind.Utc)
        };
        var projectErp = new Project
        {
            ProjectCode      = "ERP",
            Name             = "ERP Upgrade",
            Description      = "Major upgrade of the enterprise ERP system including GL, AP, AR, and procurement modules.",
            Status           = ProjectStatus.Planning,
            StartDate        = new DateTime(2026, 5, 1, 0, 0, 0, DateTimeKind.Utc),
            TargetEndDate    = new DateTime(2027, 3, 31, 0, 0, 0, DateTimeKind.Utc),
            ProjectManagerUpn = admin,
            CreatedByUpn     = admin,
            CreatedDate      = new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc)
        };
        var projectDpm = new Project
        {
            ProjectCode      = "DPM",
            Name             = "Data Platform Migration",
            Description      = "Migration of on-premise data pipelines to Microsoft Fabric with full medallion architecture (Bronze, Silver, Gold).",
            Status           = ProjectStatus.Active,
            StartDate        = new DateTime(2026, 2, 1, 0, 0, 0, DateTimeKind.Utc),
            TargetEndDate    = new DateTime(2026, 12, 31, 0, 0, 0, DateTimeKind.Utc),
            ProjectManagerUpn = admin,
            CreatedByUpn     = admin,
            CreatedDate      = new DateTime(2026, 1, 20, 0, 0, 0, DateTimeKind.Utc)
        };
        db.Projects.AddRange(projectWeb, projectErp, projectDpm);
        await db.SaveChangesAsync();

        // ─── 4. Project Teams ────────────────────────────────────────────────
        db.ProjectTeams.AddRange(
            new ProjectTeam { ProjectId = projectWeb.Id, TeamId = teamFinance.Id,   AssignedByUpn = admin, AssignedDate = now },
            new ProjectTeam { ProjectId = projectErp.Id, TeamId = teamInfra.Id,     AssignedByUpn = admin, AssignedDate = now },
            new ProjectTeam { ProjectId = projectDpm.Id, TeamId = teamDataEng.Id,   AssignedByUpn = admin, AssignedDate = now }
        );
        await db.SaveChangesAsync();

        // ─── 5. Project Members ──────────────────────────────────────────────
        // WEB members: chris(admin) + j.smith, a.johnson, r.patel, m.chen, t.williams
        var webMemAdmin     = new ProjectMember { ProjectId = projectWeb.Id, UserUpn = admin,                              DisplayName = "Chris Massey",   Role = "Admin",  AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var webMemSmith     = new ProjectMember { ProjectId = projectWeb.Id, UserUpn = "j.smith@seaboardfoods.com",        DisplayName = "James Smith",    Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var webMemJohnson   = new ProjectMember { ProjectId = projectWeb.Id, UserUpn = "a.johnson@seaboardfoods.com",      DisplayName = "Alice Johnson",  Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var webMemPatel     = new ProjectMember { ProjectId = projectWeb.Id, UserUpn = "r.patel@seaboardfoods.com",        DisplayName = "Raj Patel",      Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var webMemChen      = new ProjectMember { ProjectId = projectWeb.Id, UserUpn = "m.chen@seaboardfoods.com",         DisplayName = "Ming Chen",      Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var webMemWilliams  = new ProjectMember { ProjectId = projectWeb.Id, UserUpn = "t.williams@seaboardfoods.com",     DisplayName = "Tyler Williams", Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };

        // ERP members: chris(admin) + s.rodriguez, k.brown, d.nguyen, r.patel, a.johnson
        var erpMemAdmin     = new ProjectMember { ProjectId = projectErp.Id, UserUpn = admin,                              DisplayName = "Chris Massey",    Role = "Admin",  AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var erpMemRodriguez = new ProjectMember { ProjectId = projectErp.Id, UserUpn = "s.rodriguez@seaboardfoods.com",    DisplayName = "Sofia Rodriguez", Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var erpMemBrown     = new ProjectMember { ProjectId = projectErp.Id, UserUpn = "k.brown@seaboardfoods.com",        DisplayName = "Kevin Brown",     Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var erpMemNguyen    = new ProjectMember { ProjectId = projectErp.Id, UserUpn = "d.nguyen@seaboardfoods.com",       DisplayName = "David Nguyen",    Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var erpMemPatel     = new ProjectMember { ProjectId = projectErp.Id, UserUpn = "r.patel@seaboardfoods.com",        DisplayName = "Raj Patel",       Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var erpMemJohnson   = new ProjectMember { ProjectId = projectErp.Id, UserUpn = "a.johnson@seaboardfoods.com",      DisplayName = "Alice Johnson",   Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };

        // DPM members: chris(admin) + t.williams, m.chen, s.rodriguez, k.brown, d.nguyen
        var dpmMemAdmin     = new ProjectMember { ProjectId = projectDpm.Id, UserUpn = admin,                              DisplayName = "Chris Massey",    Role = "Admin",  AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var dpmMemWilliams  = new ProjectMember { ProjectId = projectDpm.Id, UserUpn = "t.williams@seaboardfoods.com",     DisplayName = "Tyler Williams",  Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var dpmMemChen      = new ProjectMember { ProjectId = projectDpm.Id, UserUpn = "m.chen@seaboardfoods.com",         DisplayName = "Ming Chen",       Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var dpmMemRodriguez = new ProjectMember { ProjectId = projectDpm.Id, UserUpn = "s.rodriguez@seaboardfoods.com",    DisplayName = "Sofia Rodriguez", Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var dpmMemBrown     = new ProjectMember { ProjectId = projectDpm.Id, UserUpn = "k.brown@seaboardfoods.com",        DisplayName = "Kevin Brown",     Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };
        var dpmMemNguyen    = new ProjectMember { ProjectId = projectDpm.Id, UserUpn = "d.nguyen@seaboardfoods.com",       DisplayName = "David Nguyen",    Role = "Member", AddedByUpn = admin, AddedDate = joinDate, IsActive = true };

        db.ProjectMembers.AddRange(
            webMemAdmin, webMemSmith, webMemJohnson, webMemPatel, webMemChen, webMemWilliams,
            erpMemAdmin, erpMemRodriguez, erpMemBrown, erpMemNguyen, erpMemPatel, erpMemJohnson,
            dpmMemAdmin, dpmMemWilliams, dpmMemChen, dpmMemRodriguez, dpmMemBrown, dpmMemNguyen
        );
        await db.SaveChangesAsync();

        // ─── 6. Project Member Roles ─────────────────────────────────────────
        db.ProjectMemberRoles.AddRange(
            // WEB
            new ProjectMemberRole { ProjectMemberId = webMemAdmin.Id,    ProjectRoleId = rolePM.Id,  AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = webMemSmith.Id,    ProjectRoleId = roleDev.Id, AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = webMemJohnson.Id,  ProjectRoleId = roleBA.Id,  AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = webMemPatel.Id,    ProjectRoleId = roleDev.Id, AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = webMemChen.Id,     ProjectRoleId = roleDA.Id,  AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = webMemWilliams.Id, ProjectRoleId = roleDev.Id, AssignedByUpn = admin, AssignedDate = joinDate },
            // ERP
            new ProjectMemberRole { ProjectMemberId = erpMemAdmin.Id,     ProjectRoleId = rolePM.Id,  AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = erpMemRodriguez.Id, ProjectRoleId = roleBA.Id,  AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = erpMemBrown.Id,     ProjectRoleId = rolePM.Id,  AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = erpMemNguyen.Id,    ProjectRoleId = roleDev.Id, AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = erpMemPatel.Id,     ProjectRoleId = roleDev.Id, AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = erpMemJohnson.Id,   ProjectRoleId = roleBA.Id,  AssignedByUpn = admin, AssignedDate = joinDate },
            // DPM
            new ProjectMemberRole { ProjectMemberId = dpmMemAdmin.Id,     ProjectRoleId = rolePM.Id,  AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = dpmMemWilliams.Id,  ProjectRoleId = roleDev.Id, AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = dpmMemChen.Id,      ProjectRoleId = roleDA.Id,  AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = dpmMemRodriguez.Id, ProjectRoleId = roleBA.Id,  AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = dpmMemBrown.Id,     ProjectRoleId = roleDA.Id,  AssignedByUpn = admin, AssignedDate = joinDate },
            new ProjectMemberRole { ProjectMemberId = dpmMemNguyen.Id,    ProjectRoleId = roleDev.Id, AssignedByUpn = admin, AssignedDate = joinDate }
        );
        await db.SaveChangesAsync();

        // ─── 7. Milestones ───────────────────────────────────────────────────
        // WEB milestones
        var webM1 = new Milestone
        {
            ProjectId    = projectWeb.Id,
            Name         = "Requirements Finalization",
            Description  = "All functional and non-functional requirements signed off by stakeholders.",
            StartDate    = new DateTime(2026, 1, 15, 0, 0, 0, DateTimeKind.Utc),
            TargetDate   = new DateTime(2026, 2, 28, 0, 0, 0, DateTimeKind.Utc),
            Status       = MilestoneStatus.Completed,
            CreatedByUpn = admin,
            CreatedDate  = new DateTime(2026, 1, 15, 0, 0, 0, DateTimeKind.Utc)
        };
        var webM2 = new Milestone
        {
            ProjectId    = projectWeb.Id,
            Name         = "Design System & Prototype Approval",
            Description  = "Final design system tokens, component library, and hi-fi prototype approved.",
            StartDate    = new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc),
            TargetDate   = new DateTime(2026, 3, 31, 0, 0, 0, DateTimeKind.Utc),
            Status       = MilestoneStatus.Completed,
            CreatedByUpn = admin,
            CreatedDate  = new DateTime(2026, 1, 15, 0, 0, 0, DateTimeKind.Utc)
        };
        var webM3 = new Milestone
        {
            ProjectId    = projectWeb.Id,
            Name         = "Frontend Development Complete",
            Description  = "All pages implemented, responsive, and passing accessibility audit.",
            StartDate    = new DateTime(2026, 4, 1, 0, 0, 0, DateTimeKind.Utc),
            TargetDate   = new DateTime(2026, 6, 30, 0, 0, 0, DateTimeKind.Utc),
            Status       = MilestoneStatus.OnTrack,
            CreatedByUpn = admin,
            CreatedDate  = new DateTime(2026, 1, 15, 0, 0, 0, DateTimeKind.Utc)
        };
        var webM4 = new Milestone
        {
            ProjectId    = projectWeb.Id,
            Name         = "User Acceptance Testing",
            Description  = "Full UAT cycle completed with business sign-off. All P1/P2 issues resolved.",
            StartDate    = new DateTime(2026, 7, 1, 0, 0, 0, DateTimeKind.Utc),
            TargetDate   = new DateTime(2026, 8, 31, 0, 0, 0, DateTimeKind.Utc),
            Status       = MilestoneStatus.OnTrack,
            CreatedByUpn = admin,
            CreatedDate  = new DateTime(2026, 1, 15, 0, 0, 0, DateTimeKind.Utc)
        };

        // ERP milestones
        var erpM1 = new Milestone
        {
            ProjectId    = projectErp.Id,
            Name         = "Requirements & Scoping",
            Description  = "Completion of all business requirements, scope boundaries, and vendor RFQ.",
            StartDate    = new DateTime(2026, 5, 1, 0, 0, 0, DateTimeKind.Utc),
            TargetDate   = new DateTime(2026, 5, 31, 0, 0, 0, DateTimeKind.Utc),
            Status       = MilestoneStatus.OnTrack,
            CreatedByUpn = admin,
            CreatedDate  = new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc)
        };
        var erpM2 = new Milestone
        {
            ProjectId    = projectErp.Id,
            Name         = "Vendor Selection & Contracting",
            Description  = "Final vendor selected, contract negotiated, and implementation partner engaged.",
            StartDate    = new DateTime(2026, 6, 1, 0, 0, 0, DateTimeKind.Utc),
            TargetDate   = new DateTime(2026, 7, 31, 0, 0, 0, DateTimeKind.Utc),
            Status       = MilestoneStatus.OnTrack,
            CreatedByUpn = admin,
            CreatedDate  = new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc)
        };
        var erpM3 = new Milestone
        {
            ProjectId    = projectErp.Id,
            Name         = "Pilot System Setup & Configuration",
            Description  = "Pilot environment configured with core GL / AP / AR modules for UAT.",
            StartDate    = new DateTime(2026, 8, 1, 0, 0, 0, DateTimeKind.Utc),
            TargetDate   = new DateTime(2026, 9, 30, 0, 0, 0, DateTimeKind.Utc),
            Status       = MilestoneStatus.OnTrack,
            CreatedByUpn = admin,
            CreatedDate  = new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc)
        };

        // DPM milestones
        var dpmM1 = new Milestone
        {
            ProjectId    = projectDpm.Id,
            Name         = "Infrastructure & Workspace Setup",
            Description  = "Fabric workspaces provisioned, Bicep templates deployed, Key Vault secrets loaded.",
            StartDate    = new DateTime(2026, 2, 1, 0, 0, 0, DateTimeKind.Utc),
            TargetDate   = new DateTime(2026, 2, 28, 0, 0, 0, DateTimeKind.Utc),
            Status       = MilestoneStatus.Completed,
            CreatedByUpn = admin,
            CreatedDate  = new DateTime(2026, 1, 20, 0, 0, 0, DateTimeKind.Utc)
        };
        var dpmM2 = new Milestone
        {
            ProjectId    = projectDpm.Id,
            Name         = "Bronze Layer Complete",
            Description  = "All IBM i source tables ingested via Open Mirror CDC with schema validated.",
            StartDate    = new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc),
            TargetDate   = new DateTime(2026, 3, 31, 0, 0, 0, DateTimeKind.Utc),
            Status       = MilestoneStatus.Completed,
            CreatedByUpn = admin,
            CreatedDate  = new DateTime(2026, 1, 20, 0, 0, 0, DateTimeKind.Utc)
        };
        var dpmM3 = new Milestone
        {
            ProjectId    = projectDpm.Id,
            Name         = "Silver Layer Development",
            Description  = "Shaped notebooks for all domains complete, typed, aliased, and deduplicated.",
            StartDate    = new DateTime(2026, 4, 1, 0, 0, 0, DateTimeKind.Utc),
            TargetDate   = new DateTime(2026, 6, 30, 0, 0, 0, DateTimeKind.Utc),
            Status       = MilestoneStatus.OnTrack,
            CreatedByUpn = admin,
            CreatedDate  = new DateTime(2026, 1, 20, 0, 0, 0, DateTimeKind.Utc)
        };
        var dpmM4 = new Milestone
        {
            ProjectId    = projectDpm.Id,
            Name         = "Gold Layer & Reporting Ready",
            Description  = "Star schema facts/dims deployed, PBI datasets published, RLS validated.",
            StartDate    = new DateTime(2026, 7, 1, 0, 0, 0, DateTimeKind.Utc),
            TargetDate   = new DateTime(2026, 9, 30, 0, 0, 0, DateTimeKind.Utc),
            Status       = MilestoneStatus.OnTrack,
            CreatedByUpn = admin,
            CreatedDate  = new DateTime(2026, 1, 20, 0, 0, 0, DateTimeKind.Utc)
        };

        db.Milestones.AddRange(webM1, webM2, webM3, webM4, erpM1, erpM2, erpM3, dpmM1, dpmM2, dpmM3, dpmM4);
        await db.SaveChangesAsync();

        // ─── 8. Issues ───────────────────────────────────────────────────────
        var webCreated = new DateTime(2026, 1, 20, 0, 0, 0, DateTimeKind.Utc);
        var erpCreated = new DateTime(2026, 3, 5, 0, 0, 0, DateTimeKind.Utc);
        var dpmCreated = new DateTime(2026, 2, 5, 0, 0, 0, DateTimeKind.Utc);

        // ------ WEB Issues ------
        var webIssues = new List<Issue>
        {
            new() { ProjectId = projectWeb.Id, IssueNumber = 1,  Title = "Homepage layout does not adapt on mobile screens",           Status = IssueStatus.InProgress, Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Bug,      AssigneeUpn = "j.smith@seaboardfoods.com",   CreatedByUpn = admin,                            CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 2,  Title = "Navigation menu items misaligned in Safari",                Status = IssueStatus.Open,       Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Bug,      AssigneeUpn = "r.patel@seaboardfoods.com",   CreatedByUpn = "j.smith@seaboardfoods.com",   CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 3,  Title = "Update brand color tokens across design system",            Status = IssueStatus.InProgress, Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "a.johnson@seaboardfoods.com", CreatedByUpn = admin,                            CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 4,  Title = "Contact form missing email validation",                     Status = IssueStatus.Open,       Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Bug,      AssigneeUpn = "r.patel@seaboardfoods.com",   CreatedByUpn = "a.johnson@seaboardfoods.com", CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 5,  Title = "Accessibility audit fails on hero section images",          Status = IssueStatus.Open,       Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Task,     AssigneeUpn = "a.johnson@seaboardfoods.com", CreatedByUpn = admin,                            CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 6,  Title = "SEO metadata missing on product pages",                    Status = IssueStatus.InProgress, Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "t.williams@seaboardfoods.com",CreatedByUpn = "j.smith@seaboardfoods.com",   CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 7,  Title = "Performance bottleneck on large image loading",            Status = IssueStatus.InProgress, Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Bug,      AssigneeUpn = "j.smith@seaboardfoods.com",   CreatedByUpn = admin,                            CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 8,  Title = "Footer links broken after domain migration",               Status = IssueStatus.Open,       Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Bug,      AssigneeUpn = "r.patel@seaboardfoods.com",   CreatedByUpn = "t.williams@seaboardfoods.com",CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 9,  Title = "Integrate Google Analytics 4 tracking",                   Status = IssueStatus.Open,       Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Task,     AssigneeUpn = "m.chen@seaboardfoods.com",    CreatedByUpn = admin,                            CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 10, Title = "Dark mode preference not persisting across sessions",      Status = IssueStatus.Open,       Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Bug,      AssigneeUpn = "j.smith@seaboardfoods.com",   CreatedByUpn = "r.patel@seaboardfoods.com",   CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 11, Title = "Third-party cookie compliance review required",           Status = IssueStatus.Open,       Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Risk,     AssigneeUpn = admin,                          CreatedByUpn = admin,                            CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 12, Title = "CMS content migration script fails on special characters", Status = IssueStatus.InProgress, Severity = IssueSeverity.Critical, Priority = IssuePriority.P1, Category = IssueCategory.Bug,      AssigneeUpn = "r.patel@seaboardfoods.com",   CreatedByUpn = admin,                            CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 13, Title = "Sitemap XML generation missing dynamic pages",            Status = IssueStatus.Open,       Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Task,     AssigneeUpn = "t.williams@seaboardfoods.com",CreatedByUpn = "a.johnson@seaboardfoods.com", CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 14, Title = "A/B test framework needed for homepage hero",             Status = IssueStatus.Open,       Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Question, AssigneeUpn = admin,                          CreatedByUpn = "m.chen@seaboardfoods.com",    CreatedDate = webCreated },
            new() { ProjectId = projectWeb.Id, IssueNumber = 15, Title = "Browser cache headers not set for static assets",         Status = IssueStatus.Resolved,   Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Bug,      AssigneeUpn = "j.smith@seaboardfoods.com",   CreatedByUpn = "r.patel@seaboardfoods.com",   CreatedDate = new DateTime(2026, 2, 10, 0, 0, 0, DateTimeKind.Utc), ResolvedByUpn = "j.smith@seaboardfoods.com", ResolvedDate  = new DateTime(2026, 3, 5, 0, 0, 0, DateTimeKind.Utc),  ResolutionNotes = "Added max-age=31536000 cache-control headers via CDN config. Verified with Lighthouse." },
            new() { ProjectId = projectWeb.Id, IssueNumber = 16, Title = "Login redirect loop observed in staging",                 Status = IssueStatus.Resolved,   Severity = IssueSeverity.Critical, Priority = IssuePriority.P1, Category = IssueCategory.Bug,      AssigneeUpn = "r.patel@seaboardfoods.com",   CreatedByUpn = admin,                            CreatedDate = new DateTime(2026, 2, 15, 0, 0, 0, DateTimeKind.Utc), ResolvedByUpn = "r.patel@seaboardfoods.com", ResolvedDate  = new DateTime(2026, 2, 20, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "Root cause: duplicate session cookie domain attribute. Fixed SWA auth config and re-deployed." },
            new() { ProjectId = projectWeb.Id, IssueNumber = 17, Title = "Broken image references after CDN migration",             Status = IssueStatus.Resolved,   Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Bug,      AssigneeUpn = "t.williams@seaboardfoods.com",CreatedByUpn = "j.smith@seaboardfoods.com",   CreatedDate = new DateTime(2026, 3, 10, 0, 0, 0, DateTimeKind.Utc), ResolvedByUpn = "t.williams@seaboardfoods.com", ResolvedDate = new DateTime(2026, 3, 18, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "Updated all asset paths to use CDN base URL environment variable. All images confirmed 200." },
            new() { ProjectId = projectWeb.Id, IssueNumber = 18, Title = "Old landing page redirect cleaned up",                    Status = IssueStatus.Closed,     Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Task,     AssigneeUpn = "a.johnson@seaboardfoods.com", CreatedByUpn = admin,                            CreatedDate = new DateTime(2026, 2, 1, 0, 0, 0, DateTimeKind.Utc),  ResolvedByUpn = admin,                          ResolvedDate  = new DateTime(2026, 2, 28, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "Redirect rules removed. Old path returns 404 as expected." },
            new() { ProjectId = projectWeb.Id, IssueNumber = 19, Title = "Legacy PDF brochure links updated",                       Status = IssueStatus.Closed,     Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Task,     AssigneeUpn = "m.chen@seaboardfoods.com",    CreatedByUpn = "a.johnson@seaboardfoods.com", CreatedDate = new DateTime(2026, 2, 1, 0, 0, 0, DateTimeKind.Utc),  ResolvedByUpn = "a.johnson@seaboardfoods.com", ResolvedDate = new DateTime(2026, 2, 28, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "All 14 PDF links updated to new storage paths and tested." },
            new() { ProjectId = projectWeb.Id, IssueNumber = 20, Title = "Project kickoff task list completed",                     Status = IssueStatus.Closed,     Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Task,     AssigneeUpn = admin,                          CreatedByUpn = admin,                            CreatedDate = new DateTime(2026, 1, 16, 0, 0, 0, DateTimeKind.Utc), ResolvedByUpn = admin,                          ResolvedDate  = new DateTime(2026, 1, 31, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "Kickoff checklist signed off. Project formally underway." }
        };

        // ------ ERP Issues ------
        var erpIssues = new List<Issue>
        {
            new() { ProjectId = projectErp.Id, IssueNumber = 1,  Title = "Define ERP module requirements for Finance",             Status = IssueStatus.InProgress, Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Task,     AssigneeUpn = "s.rodriguez@seaboardfoods.com", CreatedByUpn = admin,                              CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 2,  Title = "Legacy GL accounts mapping to new chart of accounts",    Status = IssueStatus.InProgress, Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Task,     AssigneeUpn = "a.johnson@seaboardfoods.com",   CreatedByUpn = "s.rodriguez@seaboardfoods.com", CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 3,  Title = "Data migration risks from legacy system assessed",       Status = IssueStatus.Open,       Severity = IssueSeverity.Critical, Priority = IssuePriority.P1, Category = IssueCategory.Risk,     AssigneeUpn = "r.patel@seaboardfoods.com",     CreatedByUpn = admin,                              CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 4,  Title = "Vendor evaluation scorecard needs completion",          Status = IssueStatus.Open,       Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "k.brown@seaboardfoods.com",     CreatedByUpn = "k.brown@seaboardfoods.com",     CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 5,  Title = "Integration requirements with HR system unclear",       Status = IssueStatus.Open,       Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Question, AssigneeUpn = "d.nguyen@seaboardfoods.com",    CreatedByUpn = admin,                              CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 6,  Title = "Chart of accounts cleanup before data migration",       Status = IssueStatus.InProgress, Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "a.johnson@seaboardfoods.com",   CreatedByUpn = "s.rodriguez@seaboardfoods.com", CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 7,  Title = "Custom approval workflow for POs exceeding $50k",       Status = IssueStatus.Open,       Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Task,     AssigneeUpn = "d.nguyen@seaboardfoods.com",    CreatedByUpn = admin,                              CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 8,  Title = "UAT environment provisioning and configuration",        Status = IssueStatus.Open,       Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "k.brown@seaboardfoods.com",     CreatedByUpn = "d.nguyen@seaboardfoods.com",    CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 9,  Title = "End-user training plan not yet created",                Status = IssueStatus.Open,       Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Task,     AssigneeUpn = "s.rodriguez@seaboardfoods.com", CreatedByUpn = admin,                              CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 10, Title = "ERP system performance baseline not established",       Status = IssueStatus.InProgress, Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "r.patel@seaboardfoods.com",     CreatedByUpn = "k.brown@seaboardfoods.com",     CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 11, Title = "Data archival policy for 7-year retention required",    Status = IssueStatus.Open,       Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Risk,     AssigneeUpn = admin,                            CreatedByUpn = admin,                              CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 12, Title = "Vendor API documentation is incomplete",                Status = IssueStatus.Open,       Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Bug,      AssigneeUpn = "d.nguyen@seaboardfoods.com",    CreatedByUpn = "r.patel@seaboardfoods.com",     CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 13, Title = "Currency conversion rounding error in demo environment", Status = IssueStatus.InProgress, Severity = IssueSeverity.Critical, Priority = IssuePriority.P1, Category = IssueCategory.Bug,      AssigneeUpn = "a.johnson@seaboardfoods.com",   CreatedByUpn = admin,                              CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 14, Title = "Rollback plan for cutover weekend not defined",         Status = IssueStatus.Open,       Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Risk,     AssigneeUpn = admin,                            CreatedByUpn = "s.rodriguez@seaboardfoods.com", CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 15, Title = "Licensing confirmation needed for 200+ concurrent users",Status = IssueStatus.Open,       Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Question, AssigneeUpn = "k.brown@seaboardfoods.com",     CreatedByUpn = admin,                              CreatedDate = erpCreated },
            new() { ProjectId = projectErp.Id, IssueNumber = 16, Title = "Discovery workshop outcomes documented",                 Status = IssueStatus.Resolved,   Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "s.rodriguez@seaboardfoods.com", CreatedByUpn = admin,                              CreatedDate = new DateTime(2026, 3, 5, 0, 0, 0, DateTimeKind.Utc),  ResolvedByUpn = "s.rodriguez@seaboardfoods.com", ResolvedDate = new DateTime(2026, 3, 25, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "Workshop notes compiled, reviewed and signed off. Uploaded to SharePoint project library." },
            new() { ProjectId = projectErp.Id, IssueNumber = 17, Title = "Project charter approved by steering committee",        Status = IssueStatus.Closed,     Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Task,     AssigneeUpn = admin,                            CreatedByUpn = admin,                              CreatedDate = new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc),  ResolvedByUpn = admin,                            ResolvedDate = new DateTime(2026, 3, 10, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "Charter v1.1 approved. Filed in project governance folder." },
            new() { ProjectId = projectErp.Id, IssueNumber = 18, Title = "Stakeholder communication plan approved",               Status = IssueStatus.Closed,     Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Task,     AssigneeUpn = "k.brown@seaboardfoods.com",     CreatedByUpn = admin,                              CreatedDate = new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc),  ResolvedByUpn = "k.brown@seaboardfoods.com",      ResolvedDate = new DateTime(2026, 3, 15, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "Communication calendar and distribution list confirmed." },
            new() { ProjectId = projectErp.Id, IssueNumber = 19, Title = "ERP RFQ sent to shortlisted vendors",                  Status = IssueStatus.Resolved,   Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "k.brown@seaboardfoods.com",     CreatedByUpn = "k.brown@seaboardfoods.com",     CreatedDate = new DateTime(2026, 3, 5, 0, 0, 0, DateTimeKind.Utc),  ResolvedByUpn = "k.brown@seaboardfoods.com",      ResolvedDate = new DateTime(2026, 4, 1, 0, 0, 0, DateTimeKind.Utc),  ResolutionNotes = "RFQ sent to SAP, Oracle, and Microsoft Dynamics. Responses due May 14." },
            new() { ProjectId = projectErp.Id, IssueNumber = 20, Title = "Business case and ROI analysis finalized",              Status = IssueStatus.Closed,     Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Task,     AssigneeUpn = admin,                            CreatedByUpn = admin,                              CreatedDate = new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc),  ResolvedByUpn = admin,                            ResolvedDate = new DateTime(2026, 3, 20, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "Board-approved ROI model. 3-year payback confirmed." }
        };

        // ------ DPM Issues ------
        var dpmIssues = new List<Issue>
        {
            new() { ProjectId = projectDpm.Id, IssueNumber = 1,  Title = "Bronze layer schema for IBM i mirror tables",            Status = IssueStatus.InProgress, Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Task,     AssigneeUpn = "t.williams@seaboardfoods.com",  CreatedByUpn = admin,                             CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 2,  Title = "Fabric workspace provisioning and scaffolding",          Status = IssueStatus.Resolved,   Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Task,     AssigneeUpn = "m.chen@seaboardfoods.com",      CreatedByUpn = admin,                             CreatedDate = new DateTime(2026, 2, 1, 0, 0, 0, DateTimeKind.Utc),  ResolvedByUpn = "m.chen@seaboardfoods.com",     ResolvedDate = new DateTime(2026, 2, 20, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "DEV and PROD workspaces provisioned. Lakehouses, notebooks, and pipelines scaffolded." },
            new() { ProjectId = projectDpm.Id, IssueNumber = 3,  Title = "Source connection strings must be secured in Key Vault", Status = IssueStatus.Open,       Severity = IssueSeverity.Critical, Priority = IssuePriority.P1, Category = IssueCategory.Risk,     AssigneeUpn = "k.brown@seaboardfoods.com",     CreatedByUpn = admin,                             CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 4,  Title = "CDC lag exceeds SLA during peak load windows",          Status = IssueStatus.InProgress, Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Bug,      AssigneeUpn = "d.nguyen@seaboardfoods.com",    CreatedByUpn = "t.williams@seaboardfoods.com",  CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 5,  Title = "Silver shaped notebook for Customer domain",             Status = IssueStatus.InProgress, Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "s.rodriguez@seaboardfoods.com", CreatedByUpn = admin,                             CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 6,  Title = "Gold star schema design for Sales reporting",            Status = IssueStatus.Open,       Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Task,     AssigneeUpn = "m.chen@seaboardfoods.com",      CreatedByUpn = admin,                             CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 7,  Title = "Data quality rules needed for Product master",           Status = IssueStatus.Open,       Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "s.rodriguez@seaboardfoods.com", CreatedByUpn = "t.williams@seaboardfoods.com",  CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 8,  Title = "PBI dataset deployment automation via CI/CD",            Status = IssueStatus.Open,       Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "t.williams@seaboardfoods.com",  CreatedByUpn = admin,                             CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 9,  Title = "Row-level security on Gold warehouse not configured",    Status = IssueStatus.Open,       Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Risk,     AssigneeUpn = admin,                            CreatedByUpn = admin,                             CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 10, Title = "Open Mirror latency spike under investigation",          Status = IssueStatus.InProgress, Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Bug,      AssigneeUpn = "d.nguyen@seaboardfoods.com",    CreatedByUpn = "m.chen@seaboardfoods.com",      CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 11, Title = "Bronze naming conventions not fully documented",         Status = IssueStatus.Open,       Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Task,     AssigneeUpn = "s.rodriguez@seaboardfoods.com", CreatedByUpn = admin,                             CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 12, Title = "Retention policy for raw Delta files undefined",         Status = IssueStatus.Open,       Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Question, AssigneeUpn = admin,                            CreatedByUpn = "k.brown@seaboardfoods.com",     CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 13, Title = "Unity Catalog schema alignment with target model",       Status = IssueStatus.Open,       Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "m.chen@seaboardfoods.com",      CreatedByUpn = admin,                             CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 14, Title = "Lakehouse storage cost optimization review",             Status = IssueStatus.Open,       Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Question, AssigneeUpn = "k.brown@seaboardfoods.com",     CreatedByUpn = "d.nguyen@seaboardfoods.com",    CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 15, Title = "Data lineage mapping for all Bronze tables",             Status = IssueStatus.Open,       Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "s.rodriguez@seaboardfoods.com", CreatedByUpn = admin,                             CreatedDate = dpmCreated },
            new() { ProjectId = projectDpm.Id, IssueNumber = 16, Title = "Infrastructure provisioned and validated via Bicep",     Status = IssueStatus.Resolved,   Severity = IssueSeverity.Medium,   Priority = IssuePriority.P3, Category = IssueCategory.Task,     AssigneeUpn = "k.brown@seaboardfoods.com",     CreatedByUpn = admin,                             CreatedDate = new DateTime(2026, 2, 1, 0, 0, 0, DateTimeKind.Utc),  ResolvedByUpn = "k.brown@seaboardfoods.com",    ResolvedDate = new DateTime(2026, 2, 25, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "Bicep deployment passed for DEV and PROD. Resource groups, App Service, Key Vault, and SQL confirmed." },
            new() { ProjectId = projectDpm.Id, IssueNumber = 17, Title = "Workspace access control policies validated",             Status = IssueStatus.Resolved,   Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Task,     AssigneeUpn = admin,                            CreatedByUpn = admin,                             CreatedDate = new DateTime(2026, 2, 5, 0, 0, 0, DateTimeKind.Utc),  ResolvedByUpn = admin,                          ResolvedDate  = new DateTime(2026, 2, 28, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "RBAC roles confirmed — Admin, Contributor, Viewer. No over-privileged accounts." },
            new() { ProjectId = projectDpm.Id, IssueNumber = 18, Title = "Bronze ingestion pipeline for Inventory tables complete",  Status = IssueStatus.Resolved,   Severity = IssueSeverity.High,     Priority = IssuePriority.P2, Category = IssueCategory.Task,     AssigneeUpn = "t.williams@seaboardfoods.com",  CreatedByUpn = "t.williams@seaboardfoods.com",  CreatedDate = new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc),  ResolvedByUpn = "t.williams@seaboardfoods.com", ResolvedDate = new DateTime(2026, 3, 28, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "Mirror CDC confirmed for 12 Inventory tables. Delta format validated, no schema drift." },
            new() { ProjectId = projectDpm.Id, IssueNumber = 19, Title = "Initial data catalog taxonomy populated",                  Status = IssueStatus.Closed,     Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Task,     AssigneeUpn = "s.rodriguez@seaboardfoods.com", CreatedByUpn = admin,                             CreatedDate = new DateTime(2026, 2, 5, 0, 0, 0, DateTimeKind.Utc),  ResolvedByUpn = "s.rodriguez@seaboardfoods.com",ResolvedDate = new DateTime(2026, 3, 5, 0, 0, 0, DateTimeKind.Utc),  ResolutionNotes = "Domains, sub-domains, and table classifications entered. Governance review complete." },
            new() { ProjectId = projectDpm.Id, IssueNumber = 20, Title = "Project governance framework approved",                    Status = IssueStatus.Closed,     Severity = IssueSeverity.Low,      Priority = IssuePriority.P4, Category = IssueCategory.Task,     AssigneeUpn = admin,                            CreatedByUpn = admin,                             CreatedDate = new DateTime(2026, 2, 1, 0, 0, 0, DateTimeKind.Utc),  ResolvedByUpn = admin,                          ResolvedDate  = new DateTime(2026, 2, 15, 0, 0, 0, DateTimeKind.Utc), ResolutionNotes = "Governance doc v1.0 approved by data leadership. Filed in project library." }
        };

        db.Issues.AddRange(webIssues);
        db.Issues.AddRange(erpIssues);
        db.Issues.AddRange(dpmIssues);
        await db.SaveChangesAsync();

        // ─── 9. Issue-Milestone Links ────────────────────────────────────────
        // WEB: issues 1-10 → webM3 (Frontend Dev), 11-13 → webM4 (UAT), 18-20 → webM1/webM2
        var issueMilestones = new List<IssueMilestone>
        {
            // WEB → webM3 (Frontend Development Complete) : issues 1-10
            new() { IssueId = webIssues[0].Id,  MilestoneId = webM3.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            new() { IssueId = webIssues[1].Id,  MilestoneId = webM3.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            new() { IssueId = webIssues[2].Id,  MilestoneId = webM3.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            new() { IssueId = webIssues[3].Id,  MilestoneId = webM3.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            new() { IssueId = webIssues[4].Id,  MilestoneId = webM3.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            new() { IssueId = webIssues[5].Id,  MilestoneId = webM3.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            new() { IssueId = webIssues[6].Id,  MilestoneId = webM3.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            new() { IssueId = webIssues[7].Id,  MilestoneId = webM3.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            new() { IssueId = webIssues[8].Id,  MilestoneId = webM3.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            new() { IssueId = webIssues[9].Id,  MilestoneId = webM3.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            // WEB → webM4 (UAT) : issues 11-13
            new() { IssueId = webIssues[10].Id, MilestoneId = webM4.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            new() { IssueId = webIssues[11].Id, MilestoneId = webM4.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            new() { IssueId = webIssues[12].Id, MilestoneId = webM4.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            // WEB → webM1 (Requirements) : issue 20
            new() { IssueId = webIssues[19].Id, MilestoneId = webM1.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            // WEB → webM2 (Design Approval) : issues 18-19
            new() { IssueId = webIssues[17].Id, MilestoneId = webM2.Id, LinkedByUpn = admin, LinkedDate = webCreated },
            new() { IssueId = webIssues[18].Id, MilestoneId = webM2.Id, LinkedByUpn = admin, LinkedDate = webCreated },

            // ERP → erpM1 (Requirements & Scoping) : issues 1-10
            new() { IssueId = erpIssues[0].Id,  MilestoneId = erpM1.Id, LinkedByUpn = admin, LinkedDate = erpCreated },
            new() { IssueId = erpIssues[1].Id,  MilestoneId = erpM1.Id, LinkedByUpn = admin, LinkedDate = erpCreated },
            new() { IssueId = erpIssues[2].Id,  MilestoneId = erpM1.Id, LinkedByUpn = admin, LinkedDate = erpCreated },
            new() { IssueId = erpIssues[3].Id,  MilestoneId = erpM1.Id, LinkedByUpn = admin, LinkedDate = erpCreated },
            new() { IssueId = erpIssues[4].Id,  MilestoneId = erpM1.Id, LinkedByUpn = admin, LinkedDate = erpCreated },
            new() { IssueId = erpIssues[5].Id,  MilestoneId = erpM1.Id, LinkedByUpn = admin, LinkedDate = erpCreated },
            new() { IssueId = erpIssues[6].Id,  MilestoneId = erpM1.Id, LinkedByUpn = admin, LinkedDate = erpCreated },
            new() { IssueId = erpIssues[7].Id,  MilestoneId = erpM1.Id, LinkedByUpn = admin, LinkedDate = erpCreated },
            new() { IssueId = erpIssues[8].Id,  MilestoneId = erpM1.Id, LinkedByUpn = admin, LinkedDate = erpCreated },
            new() { IssueId = erpIssues[9].Id,  MilestoneId = erpM1.Id, LinkedByUpn = admin, LinkedDate = erpCreated },
            // ERP → erpM2 (Vendor Selection) : issues 11-14
            new() { IssueId = erpIssues[10].Id, MilestoneId = erpM2.Id, LinkedByUpn = admin, LinkedDate = erpCreated },
            new() { IssueId = erpIssues[11].Id, MilestoneId = erpM2.Id, LinkedByUpn = admin, LinkedDate = erpCreated },
            new() { IssueId = erpIssues[12].Id, MilestoneId = erpM2.Id, LinkedByUpn = admin, LinkedDate = erpCreated },
            new() { IssueId = erpIssues[13].Id, MilestoneId = erpM2.Id, LinkedByUpn = admin, LinkedDate = erpCreated },

            // DPM → dpmM3 (Silver Layer) : issues 1-5
            new() { IssueId = dpmIssues[0].Id,  MilestoneId = dpmM3.Id, LinkedByUpn = admin, LinkedDate = dpmCreated },
            new() { IssueId = dpmIssues[2].Id,  MilestoneId = dpmM3.Id, LinkedByUpn = admin, LinkedDate = dpmCreated },
            new() { IssueId = dpmIssues[3].Id,  MilestoneId = dpmM3.Id, LinkedByUpn = admin, LinkedDate = dpmCreated },
            new() { IssueId = dpmIssues[4].Id,  MilestoneId = dpmM3.Id, LinkedByUpn = admin, LinkedDate = dpmCreated },
            new() { IssueId = dpmIssues[9].Id,  MilestoneId = dpmM3.Id, LinkedByUpn = admin, LinkedDate = dpmCreated },
            // DPM → dpmM4 (Gold Layer) : issues 6-9
            new() { IssueId = dpmIssues[5].Id,  MilestoneId = dpmM4.Id, LinkedByUpn = admin, LinkedDate = dpmCreated },
            new() { IssueId = dpmIssues[6].Id,  MilestoneId = dpmM4.Id, LinkedByUpn = admin, LinkedDate = dpmCreated },
            new() { IssueId = dpmIssues[7].Id,  MilestoneId = dpmM4.Id, LinkedByUpn = admin, LinkedDate = dpmCreated },
            new() { IssueId = dpmIssues[8].Id,  MilestoneId = dpmM4.Id, LinkedByUpn = admin, LinkedDate = dpmCreated },
            // DPM → dpmM2 (Bronze Complete) : issues 16-18
            new() { IssueId = dpmIssues[15].Id, MilestoneId = dpmM2.Id, LinkedByUpn = admin, LinkedDate = dpmCreated },
            new() { IssueId = dpmIssues[16].Id, MilestoneId = dpmM1.Id, LinkedByUpn = admin, LinkedDate = dpmCreated },
            new() { IssueId = dpmIssues[17].Id, MilestoneId = dpmM2.Id, LinkedByUpn = admin, LinkedDate = dpmCreated }
        };

        db.IssueMilestones.AddRange(issueMilestones);
        await db.SaveChangesAsync();

        // ─── 10. Issue Comments ──────────────────────────────────────────────
        var comments = new List<IssueComment>
        {
            // WEB Issue 1 — Homepage mobile layout (3 comments)
            new() { IssueId = webIssues[0].Id, CommentText = "Confirmed on iPhone 14 — the nav bar collapses but the hero section overflows. Flex wrap missing on the inner container.", AuthorUpn = "j.smith@seaboardfoods.com",  CreatedDate = webCreated.AddDays(1) },
            new() { IssueId = webIssues[0].Id, CommentText = "Adding to this sprint's backlog. Should be a one-liner fix with a media query.",                                            AuthorUpn = "a.johnson@seaboardfoods.com",CreatedDate = webCreated.AddDays(2) },
            new() { IssueId = webIssues[0].Id, CommentText = "Bumping priority to P2 — this affects roughly 40% of our traffic. Please fix before the next staging release.",             AuthorUpn = admin,                        CreatedDate = webCreated.AddDays(3) },

            // WEB Issue 2 — Safari nav menu (2 comments)
            new() { IssueId = webIssues[1].Id, CommentText = "Reproduced on Safari 17.3. The flexbox gap property behaves differently — Chrome and Firefox render fine.",                AuthorUpn = "r.patel@seaboardfoods.com",  CreatedDate = webCreated.AddDays(1) },
            new() { IssueId = webIssues[1].Id, CommentText = "Fix is in PR #14. Used align-items: center instead of flex-end. Review requested.",                                        AuthorUpn = "j.smith@seaboardfoods.com",  CreatedDate = webCreated.AddDays(4) },

            // WEB Issue 3 — Brand color tokens (3 comments)
            new() { IssueId = webIssues[2].Id, CommentText = "Design team confirmed the final token names in Figma. See design-tokens.json in the assets folder.",                       AuthorUpn = admin,                        CreatedDate = webCreated.AddDays(1) },
            new() { IssueId = webIssues[2].Id, CommentText = "Updated primary and secondary tokens in tokens.css. Accent and surface variants still need updating.",                     AuthorUpn = "a.johnson@seaboardfoods.com",CreatedDate = webCreated.AddDays(5) },
            new() { IssueId = webIssues[2].Id, CommentText = "Looks good on staging. Approve once the last two token variants are confirmed.",                                            AuthorUpn = "m.chen@seaboardfoods.com",   CreatedDate = webCreated.AddDays(7) },

            // WEB Issue 4 — Contact form email validation (2 comments)
            new() { IssueId = webIssues[3].Id, CommentText = "RFC 5322 regex pattern needed. Current implementation only checks for an @ symbol.",                                      AuthorUpn = "r.patel@seaboardfoods.com",  CreatedDate = webCreated.AddDays(1) },
            new() { IssueId = webIssues[3].Id, CommentText = "Client-side validation added. Server-side fallback in the API controller also required — cannot trust client input.",      AuthorUpn = "t.williams@seaboardfoods.com",CreatedDate = webCreated.AddDays(3) },

            // WEB Issue 5 — Accessibility audit (2 comments)
            new() { IssueId = webIssues[4].Id, CommentText = "WCAG 2.1 AA compliance is mandatory. Alt text and ARIA roles are missing on all hero images — need immediate attention.",  AuthorUpn = admin,                        CreatedDate = webCreated.AddDays(1) },
            new() { IssueId = webIssues[4].Id, CommentText = "Running axe-core on all hero images now. Will post a full accessibility report by end of week.",                           AuthorUpn = "a.johnson@seaboardfoods.com",CreatedDate = webCreated.AddDays(2) },

            // ERP Issue 1 — Finance requirements (3 comments)
            new() { IssueId = erpIssues[0].Id, CommentText = "Finance workshop scheduled for April 15. Attendee list confirmed — AP, AR, and GL leads included.",                         AuthorUpn = admin,                             CreatedDate = erpCreated.AddDays(1) },
            new() { IssueId = erpIssues[0].Id, CommentText = "Pre-read materials uploaded to the SharePoint project folder. Please review before attending.",                             AuthorUpn = "s.rodriguez@seaboardfoods.com",   CreatedDate = erpCreated.AddDays(3) },
            new() { IssueId = erpIssues[0].Id, CommentText = "AP and AR requirement docs are ready for review. GL module requirements pending Finance director input.",                   AuthorUpn = "k.brown@seaboardfoods.com",       CreatedDate = erpCreated.AddDays(5) },

            // ERP Issue 2 — GL accounts mapping (2 comments)
            new() { IssueId = erpIssues[1].Id, CommentText = "Legacy chart of accounts has 847 entries. Estimate ~60% can be auto-mapped; remainder need manual review.",                 AuthorUpn = "a.johnson@seaboardfoods.com",     CreatedDate = erpCreated.AddDays(1) },
            new() { IssueId = erpIssues[1].Id, CommentText = "Finance director sign-off required on mapping rules before the migration script can be run.",                               AuthorUpn = "s.rodriguez@seaboardfoods.com",   CreatedDate = erpCreated.AddDays(4) },

            // ERP Issue 3 — Data migration risk (3 comments)
            new() { IssueId = erpIssues[2].Id, CommentText = "Risk flagged in steering committee. R. Patel to own the mitigation plan. Due date: April 30.",                              AuthorUpn = admin,                             CreatedDate = erpCreated.AddDays(1) },
            new() { IssueId = erpIssues[2].Id, CommentText = "Initiating data quality assessment on legacy GL tables. Expect summary report within two weeks.",                           AuthorUpn = "r.patel@seaboardfoods.com",       CreatedDate = erpCreated.AddDays(3) },
            new() { IssueId = erpIssues[2].Id, CommentText = "Rollback window should be extended to 72 hours minimum. Current plan only allows 24h.",                                    AuthorUpn = "k.brown@seaboardfoods.com",       CreatedDate = erpCreated.AddDays(6) },

            // ERP Issue 4 — Vendor scorecard (2 comments)
            new() { IssueId = erpIssues[3].Id, CommentText = "Draft scorecard sent to stakeholders for review. Weighting criteria cover cost, support, integration capability.",         AuthorUpn = "s.rodriguez@seaboardfoods.com",   CreatedDate = erpCreated.AddDays(2) },
            new() { IssueId = erpIssues[3].Id, CommentText = "Scoring weights approved. Final version uploaded to SharePoint. Ready to score vendors on receipt of RFQ responses.",     AuthorUpn = admin,                             CreatedDate = erpCreated.AddDays(5) },

            // ERP Issue 5 — HR integration (2 comments)
            new() { IssueId = erpIssues[4].Id, CommentText = "SAP HR exposes OData v4 endpoints. A REST adapter in the integration layer should work. Confirming payload schemas.",      AuthorUpn = "d.nguyen@seaboardfoods.com",      CreatedDate = erpCreated.AddDays(1) },
            new() { IssueId = erpIssues[4].Id, CommentText = "HR IT needs to confirm API availability date. Cannot begin integration design until sandbox environment is ready.",        AuthorUpn = "k.brown@seaboardfoods.com",       CreatedDate = erpCreated.AddDays(4) },

            // DPM Issue 1 — Bronze schema (3 comments)
            new() { IssueId = dpmIssues[0].Id, CommentText = "Mirror tables confirmed for 15 source schemas. Naming convention applied per fabric-standards: bronze_{source}_{table}.",  AuthorUpn = "t.williams@seaboardfoods.com",    CreatedDate = dpmCreated.AddDays(1) },
            new() { IssueId = dpmIssues[0].Id, CommentText = "Please review the bronze ingestion notebook in the feature branch before merging to main.",                                 AuthorUpn = admin,                             CreatedDate = dpmCreated.AddDays(3) },
            new() { IssueId = dpmIssues[0].Id, CommentText = "Schema drift detection is enabled on the IBM i mirror job. Alerts configured for column type changes.",                     AuthorUpn = "s.rodriguez@seaboardfoods.com",   CreatedDate = dpmCreated.AddDays(5) },

            // DPM Issue 2 — Workspace provisioning (2 comments)
            new() { IssueId = dpmIssues[1].Id, CommentText = "DEV workspace created. Lakehouse scaffold, pipeline items, and notebook stubs all deployed via Bicep.",                    AuthorUpn = "m.chen@seaboardfoods.com",        CreatedDate = dpmCreated.AddDays(2) },
            new() { IssueId = dpmIssues[1].Id, CommentText = "PROD workspace pending capacity allocation. Estimated 2 weeks. Will escalate if not resolved by Feb 14.",                  AuthorUpn = admin,                             CreatedDate = dpmCreated.AddDays(5) },

            // DPM Issue 3 — Key Vault secrets (3 comments)
            new() { IssueId = dpmIssues[2].Id, CommentText = "Key Vault access policy updated. Managed identity used for Fabric authentication — no client secret stored.",              AuthorUpn = "k.brown@seaboardfoods.com",       CreatedDate = dpmCreated.AddDays(1) },
            new() { IssueId = dpmIssues[2].Id, CommentText = "All connection strings confirmed as Key Vault references. Zero plaintext secrets in the repository.",                      AuthorUpn = "t.williams@seaboardfoods.com",    CreatedDate = dpmCreated.AddDays(3) },
            new() { IssueId = dpmIssues[2].Id, CommentText = "Security scan passed. Risk downgraded from Critical to High. Full closure pending final penetration test.",                AuthorUpn = admin,                             CreatedDate = dpmCreated.AddDays(6) },

            // DPM Issue 4 — CDC lag (2 comments)
            new() { IssueId = dpmIssues[3].Id, CommentText = "Peak load window is 06:00–07:30 UTC. The CDC queue is backing up approximately 45 minutes behind source.",                 AuthorUpn = "d.nguyen@seaboardfoods.com",      CreatedDate = dpmCreated.AddDays(2) },
            new() { IssueId = dpmIssues[3].Id, CommentText = "Tuned mirror job parallelism from 4 to 12 threads. Lag now down to approximately 12 minutes. Monitoring for 48h.",        AuthorUpn = "m.chen@seaboardfoods.com",        CreatedDate = dpmCreated.AddDays(5) },

            // DPM Issue 5 — Silver Customer notebook (2 comments)
            new() { IssueId = dpmIssues[4].Id, CommentText = "Customer dimension schema drafted. Eight source tables from the IBMI mirror are involved. Joining on CUSTNBR.",             AuthorUpn = "s.rodriguez@seaboardfoods.com",   CreatedDate = dpmCreated.AddDays(1) },
            new() { IssueId = dpmIssues[4].Id, CommentText = "SCD Type 2 is required for address and name changes. Confirmed with the business on April 3.",                              AuthorUpn = "t.williams@seaboardfoods.com",    CreatedDate = dpmCreated.AddDays(4) }
        };

        db.IssueComments.AddRange(comments);
        await db.SaveChangesAsync();
    }
}
