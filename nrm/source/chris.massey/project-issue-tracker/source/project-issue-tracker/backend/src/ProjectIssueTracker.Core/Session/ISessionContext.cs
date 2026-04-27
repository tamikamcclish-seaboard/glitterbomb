namespace ProjectIssueTracker.Core.Session;

public interface ISessionContext
{
    string UserUpn { get; }
    string? DisplayName { get; }
    string ActiveRole { get; }        // "Admin" | "Member" | "Viewer"
    IReadOnlyList<string> EligibleRoles { get; }

    // Project-scoped RBAC helpers (implemented in SessionService)
    bool CanReadProject(int projectId);
    bool CanWriteToProject(int projectId);
    bool IsAdminOnProject(int projectId);
    bool IsApplicationAdmin();        // true if any project has Admin role
}
