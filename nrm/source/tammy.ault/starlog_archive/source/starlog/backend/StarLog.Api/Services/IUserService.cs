using System.Security.Claims;
using StarLog.Api.DTOs.Users;

namespace StarLog.Api.Services;

public interface IUserService
{
    Task<CurrentUserDto?> GetCurrentUserAsync(ClaimsPrincipal principal);
    Task<List<UserDto>> GetUsersAsync(ClaimsPrincipal principal);
    Task<UserDto?> GetUserByIdAsync(int id, ClaimsPrincipal principal);
    Task<UserDto?> UpdateUserRoleAsync(int id, UpdateUserRoleDto dto, ClaimsPrincipal principal);
    Task<UserDto?> UpdateUserManagerAsync(int id, UpdateUserManagerDto dto);
}
