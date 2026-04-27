using System.Text.Json;

namespace DamcoDocTracker.Api.Services;

public class StubAuthorizationProvider : IAuthorizationProvider
{
    private readonly RolesConfig _config;

    public StubAuthorizationProvider(IWebHostEnvironment env)
    {
        var rolesPath = Path.Combine(env.ContentRootPath, "roles.json");
        if (File.Exists(rolesPath))
        {
            var json = File.ReadAllText(rolesPath);
            _config = JsonSerializer.Deserialize<RolesConfig>(json,
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new RolesConfig();
        }
        else
        {
            _config = new RolesConfig();
        }
    }

    public bool IsAuthorized(string userEmail, string action, string? resource = null)
    {
        var permissions = GetPermissions(userEmail);
        return permissions.Contains("*") || permissions.Contains(action);
    }

    public IReadOnlyList<string> GetPermissions(string userEmail)
    {
        var email = userEmail.ToLowerInvariant();

        foreach (var role in _config.Roles)
        {
            if (role.Members != null &&
                role.Members.Any(m => m.Equals(email, StringComparison.OrdinalIgnoreCase)))
            {
                return role.Permissions ?? _config.DefaultPermissions;
            }
        }

        return _config.DefaultPermissions;
    }

    private sealed class RolesConfig
    {
        public List<RoleEntry> Roles { get; set; } = [];
        public List<string> DefaultPermissions { get; set; } = ["read", "comment"];
    }

    private sealed class RoleEntry
    {
        public string Name { get; set; } = "";
        public List<string>? Members { get; set; }
        public List<string>? Groups { get; set; }
        public List<string>? Permissions { get; set; }
    }
}
