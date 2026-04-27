namespace ProjectIssueTracker.Core.Session;

public static class SessionConstants
{
    public const string Admin = "Admin";
    public const string Member = "Member";
    public const string Viewer = "Viewer";

    public static readonly IReadOnlyList<string> AllRoles = [Admin, Member, Viewer];
}
