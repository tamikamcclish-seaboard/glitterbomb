using StarLog.Api.DTOs.Users;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;

namespace StarLog.Api.Mappings;

public static class UserMappings
{
    public static UserDto ToDto(this User user)
    {
        return new UserDto
        {
            Id = user.Id,
            EntraObjectId = user.EntraObjectId,
            Email = user.Email,
            DisplayName = user.DisplayName,
            Role = user.Role.ToString(),
            ResourceType = user.ResourceType.ToString(),
            ManagerId = user.ManagerId,
            ManagerName = user.Manager?.DisplayName,
            IsActive = user.IsActive,
            CreatedAt = user.CreatedAt,
            UpdatedAt = user.UpdatedAt
        };
    }

    public static CurrentUserDto ToCurrentUserDto(this User user)
    {
        return new CurrentUserDto
        {
            Id = user.Id,
            Email = user.Email,
            DisplayName = user.DisplayName,
            Role = user.Role.ToString(),
            ResourceType = user.ResourceType.ToString(),
            ManagerName = user.Manager?.DisplayName,
            Permissions = GetPermissionsForRole(user.Role)
        };
    }

    private static List<string> GetPermissionsForRole(UserRole role)
    {
        var permissions = new List<string> { "time-entry:own", "reports:own" };

        if (role >= UserRole.Manager)
        {
            permissions.AddRange(new[]
            {
                "time-entry:team:view",
                "time-entry:team:approve",
                "reports:team"
            });
        }

        if (role >= UserRole.Admin)
        {
            permissions.AddRange(new[]
            {
                "admin:users",
                "admin:projects",
                "admin:tasks",
                "admin:settings"
            });
        }

        return permissions;
    }
}
