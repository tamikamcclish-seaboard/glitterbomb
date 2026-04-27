using Microsoft.EntityFrameworkCore;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Infrastructure.Persistence;

namespace ProjectIssueTracker.Infrastructure.Persistence.Repositories;

public class AttachmentRepository : IAttachmentRepository
{
    private readonly ProjectIssueTrackerDbContext _db;

    public AttachmentRepository(ProjectIssueTrackerDbContext db)
    {
        _db = db;
    }

    public async Task<List<Attachment>> GetByIssueAsync(int issueId)
    {
        return await _db.Attachments
            .Where(a => a.IssueId == issueId)
            .ToListAsync();
    }

    public async Task<Attachment?> GetByIdAsync(int id)
    {
        return await _db.Attachments.FindAsync(id);
    }

    public async Task<long> GetTotalSizeByIssueAsync(int issueId)
    {
        return await _db.Attachments
            .Where(a => a.IssueId == issueId)
            .SumAsync(a => a.FileSizeBytes);
    }

    public async Task<Attachment> CreateAsync(Attachment attachment)
    {
        _db.Attachments.Add(attachment);
        await _db.SaveChangesAsync();
        return attachment;
    }

    public async Task DeleteAsync(int id)
    {
        var attachment = await _db.Attachments.FindAsync(id);
        if (attachment != null)
        {
            _db.Attachments.Remove(attachment);
            await _db.SaveChangesAsync();
        }
    }
}
