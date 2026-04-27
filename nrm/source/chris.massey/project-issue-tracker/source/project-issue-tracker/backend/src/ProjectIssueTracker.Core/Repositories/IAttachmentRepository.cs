using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Core.Repositories;

public interface IAttachmentRepository
{
    Task<List<Attachment>> GetByIssueAsync(int issueId);
    Task<Attachment?> GetByIdAsync(int id);
    Task<long> GetTotalSizeByIssueAsync(int issueId);
    Task<Attachment> CreateAsync(Attachment attachment);
    Task DeleteAsync(int id);
}
