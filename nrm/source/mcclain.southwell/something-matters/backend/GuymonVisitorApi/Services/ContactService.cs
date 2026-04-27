using GuymonVisitorApi.Data;
using GuymonVisitorApi.Data.Entities;
using GuymonVisitorApi.Models;
using Microsoft.EntityFrameworkCore;

namespace GuymonVisitorApi.Services;

public class ContactService : IContactService
{
    private readonly AppDbContext _db;

    public ContactService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<ContactResponse>> GetAllAsync()
    {
        return await _db.Contacts
            .OrderBy(c => c.FullName)
            .Select(c => MapToResponse(c))
            .ToListAsync();
    }

    public async Task<List<ContactResponse>> GetActiveAsync()
    {
        return await _db.Contacts
            .Where(c => c.IsActive)
            .OrderBy(c => c.FullName)
            .Select(c => MapToResponse(c))
            .ToListAsync();
    }

    public async Task<ContactResponse> CreateAsync(ContactCreateRequest request)
    {
        var emailExists = await _db.Contacts
            .AnyAsync(c => c.Email.ToLower() == request.Email.Trim().ToLower());

        if (emailExists)
            throw new InvalidOperationException($"A contact with email '{request.Email}' already exists.");

        var contact = new Contact
        {
            FullName = request.FullName.Trim(),
            Email = request.Email.Trim(),
            Phone = request.Phone.Trim(),
            Department = request.Department?.Trim(),
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.Contacts.Add(contact);
        await _db.SaveChangesAsync();
        return MapToResponse(contact);
    }

    public async Task<ContactResponse?> UpdateAsync(int id, ContactUpdateRequest request)
    {
        var contact = await _db.Contacts.FindAsync(id);
        if (contact is null) return null;

        // Check unique email (excluding current contact)
        var emailExists = await _db.Contacts
            .AnyAsync(c => c.Id != id && c.Email.ToLower() == request.Email.Trim().ToLower());

        if (emailExists)
            throw new InvalidOperationException($"A contact with email '{request.Email}' already exists.");

        contact.FullName = request.FullName.Trim();
        contact.Email = request.Email.Trim();
        contact.Phone = request.Phone.Trim();
        contact.Department = request.Department?.Trim();
        contact.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return MapToResponse(contact);
    }

    public async Task<ContactResponse?> ToggleStatusAsync(int id)
    {
        var contact = await _db.Contacts.FindAsync(id);
        if (contact is null) return null;

        contact.IsActive = !contact.IsActive;
        contact.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return MapToResponse(contact);
    }

    private static ContactResponse MapToResponse(Contact c) => new()
    {
        Id = c.Id,
        FullName = c.FullName,
        Email = c.Email,
        Phone = c.Phone,
        Department = c.Department,
        IsActive = c.IsActive
    };
}
