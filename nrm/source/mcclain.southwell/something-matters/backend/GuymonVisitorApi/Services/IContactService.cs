using GuymonVisitorApi.Models;

namespace GuymonVisitorApi.Services;

public interface IContactService
{
    Task<List<ContactResponse>> GetAllAsync();
    Task<List<ContactResponse>> GetActiveAsync();
    Task<ContactResponse> CreateAsync(ContactCreateRequest request);
    Task<ContactResponse?> UpdateAsync(int id, ContactUpdateRequest request);
    Task<ContactResponse?> ToggleStatusAsync(int id);
}
