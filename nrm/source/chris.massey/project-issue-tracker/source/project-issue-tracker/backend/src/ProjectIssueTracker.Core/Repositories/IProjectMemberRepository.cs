using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Core.Repositories;

public interface IProjectMemberRepository
{
    Task<List<ProjectMember>> GetByProjectAsync(int projectId, bool activeOnly = true);
    Task<ProjectMember?> GetByIdAsync(int id);
    Task<ProjectMember?> GetByUpnAndProjectAsync(string userUpn, int projectId);
    Task<List<string>> GetEligibleRolesAsync(string userUpn);
    Task<ProjectMember> CreateAsync(ProjectMember member);
    Task<ProjectMember> UpdateAsync(ProjectMember member);
}
