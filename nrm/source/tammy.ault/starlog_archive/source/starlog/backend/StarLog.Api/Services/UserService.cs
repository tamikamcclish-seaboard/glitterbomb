using System.Security.Claims;
using StarLog.Api.DTOs.Users;
using StarLog.Api.Mappings;
using StarLog.Api.Models.Enums;
using StarLog.Api.Repositories;

namespace StarLog.Api.Services;

public class UserService : IUserService
{
    private readonly IUserRepository _userRepository;

    public UserService(IUserRepository userRepository)
    {
        _userRepository = userRepository;
    }

    public async Task<CurrentUserDto?> GetCurrentUserAsync(ClaimsPrincipal principal)
    {
        var entraObjectId = GetEntraObjectId(principal);
        if (string.IsNullOrEmpty(entraObjectId))
            return null;

        var user = await _userRepository.GetByEntraObjectIdAsync(entraObjectId);
        return user?.ToCurrentUserDto();
    }

    public async Task<List<UserDto>> GetUsersAsync(ClaimsPrincipal principal)
    {
        var currentUser = await GetCurrentUserFromClaims(principal);
        if (currentUser is null)
            return new List<UserDto>();

        return currentUser.Role switch
        {
            UserRole.Admin => (await _userRepository.GetAllAsync()).Select(u => u.ToDto()).ToList(),
            UserRole.Manager => (await _userRepository.GetByManagerIdAsync(currentUser.Id)).Select(u => u.ToDto()).ToList(),
            _ => new List<UserDto> { currentUser.ToDto() }
        };
    }

    public async Task<UserDto?> GetUserByIdAsync(int id, ClaimsPrincipal principal)
    {
        var currentUser = await GetCurrentUserFromClaims(principal);
        if (currentUser is null)
            return null;

        var targetUser = await _userRepository.GetByIdAsync(id);
        if (targetUser is null)
            return null;

        // Admin can see anyone; Manager can see direct reports; Resource can see only self
        if (currentUser.Role == UserRole.Admin)
            return targetUser.ToDto();

        if (currentUser.Role == UserRole.Manager && targetUser.ManagerId == currentUser.Id)
            return targetUser.ToDto();

        if (targetUser.Id == currentUser.Id)
            return targetUser.ToDto();

        return null; // Not authorized to view this user
    }

    public async Task<UserDto?> UpdateUserRoleAsync(int id, UpdateUserRoleDto dto, ClaimsPrincipal principal)
    {
        var currentUser = await GetCurrentUserFromClaims(principal);
        if (currentUser is null || currentUser.Id == id)
            return null; // Cannot change own role

        var targetUser = await _userRepository.GetByIdAsync(id);
        if (targetUser is null)
            return null;

        var newRole = Enum.Parse<UserRole>(dto.Role, ignoreCase: true);
        targetUser.Role = newRole;
        await _userRepository.UpdateAsync(targetUser);

        return targetUser.ToDto();
    }

    public async Task<UserDto?> UpdateUserManagerAsync(int id, UpdateUserManagerDto dto)
    {
        var targetUser = await _userRepository.GetByIdAsync(id);
        if (targetUser is null)
            return null;

        var manager = await _userRepository.GetByIdAsync(dto.ManagerId);
        if (manager is null || !manager.IsActive)
            return null;

        targetUser.ManagerId = dto.ManagerId;
        await _userRepository.UpdateAsync(targetUser);

        // Reload to get updated Manager navigation property
        var updatedUser = await _userRepository.GetByIdAsync(id);
        return updatedUser?.ToDto();
    }

    private static string? GetEntraObjectId(ClaimsPrincipal principal)
    {
        // Try the objectidentifier claim first (set by DevAuthHandler), then fall back to NameIdentifier
        return principal.FindFirstValue("http://schemas.microsoft.com/identity/claims/objectidentifier")
            ?? principal.FindFirstValue(ClaimTypes.NameIdentifier);
    }

    private async Task<Models.User?> GetCurrentUserFromClaims(ClaimsPrincipal principal)
    {
        var entraObjectId = GetEntraObjectId(principal);
        if (string.IsNullOrEmpty(entraObjectId))
            return null;

        return await _userRepository.GetByEntraObjectIdAsync(entraObjectId);
    }
}
