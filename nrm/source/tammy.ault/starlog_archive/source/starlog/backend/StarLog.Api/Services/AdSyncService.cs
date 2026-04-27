using Microsoft.Graph;
using Microsoft.Graph.Models;
using StarLog.Api.DTOs.Users;
using StarLog.Api.Models;
using StarLog.Api.Repositories;
using User = StarLog.Api.Models.User;

namespace StarLog.Api.Services;

public class AdSyncService : IAdSyncService
{
    private readonly GraphServiceClient? _graphClient;
    private readonly IUserRepository _userRepository;
    private readonly ILogger<AdSyncService> _logger;

    private static readonly string[] UserSelectFields =
    {
        "id", "displayName", "mail", "userPrincipalName",
        "jobTitle", "department", "accountEnabled"
    };

    public AdSyncService(
        IUserRepository userRepository,
        ILogger<AdSyncService> logger,
        GraphServiceClient? graphClient = null)
    {
        _graphClient = graphClient;
        _userRepository = userRepository;
        _logger = logger;
    }

    public async Task<SyncResultDto> SyncUsersFromAdAsync()
    {
        var result = new SyncResultDto { SyncedAt = DateTime.UtcNow };

        if (_graphClient is null)
        {
            _logger.LogWarning("AD sync skipped — GraphServiceClient is not configured");
            result.Errors.Add("Graph API is not configured. AD sync is unavailable.");
            return result;
        }

        _logger.LogInformation("Starting AD user sync");

        // Step 1: Fetch all users from Graph API with pagination
        var graphUsers = await FetchAllGraphUsersAsync(result);
        _logger.LogInformation("Fetched {Count} users from Microsoft Graph", graphUsers.Count);

        // Step 2: Fetch manager relationships
        var managerMap = await FetchManagerRelationshipsAsync(graphUsers, result);

        // Step 3: Load existing users by EntraObjectId for upsert matching
        var entraObjectIds = graphUsers.Select(u => u.Id!).ToList();
        var existingUsers = await _userRepository.GetByEntraObjectIdsAsync(entraObjectIds);
        var existingByEntraId = existingUsers.ToDictionary(u => u.EntraObjectId);

        // Step 4: Upsert users (create or update)
        var usersToCreate = new List<User>();
        var usersToUpdate = new List<User>();

        // Also build a map of EntraObjectId → User for manager resolution
        var allUsersByEntraId = new Dictionary<string, User>(existingByEntraId);

        foreach (var graphUser in graphUsers)
        {
            try
            {
                var entraId = graphUser.Id!;
                var email = graphUser.Mail ?? graphUser.UserPrincipalName ?? string.Empty;
                var displayName = graphUser.DisplayName ?? string.Empty;
                var isActive = graphUser.AccountEnabled ?? true;

                if (existingByEntraId.TryGetValue(entraId, out var existingUser))
                {
                    // Update existing — preserve Role and ResourceType
                    existingUser.Email = email;
                    existingUser.DisplayName = displayName;
                    existingUser.IsActive = isActive;
                    existingUser.UpdatedAt = DateTime.UtcNow;

                    if (!isActive && existingUser.IsActive != isActive)
                        result.Deactivated++;

                    usersToUpdate.Add(existingUser);
                    result.Updated++;
                }
                else
                {
                    // Create new user
                    var newUser = new User
                    {
                        EntraObjectId = entraId,
                        Email = email,
                        DisplayName = displayName,
                        IsActive = isActive,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    };

                    usersToCreate.Add(newUser);
                    allUsersByEntraId[entraId] = newUser;
                    result.Created++;
                }
            }
            catch (Exception ex)
            {
                var userId = graphUser.Id ?? "unknown";
                _logger.LogWarning(ex, "Failed to process Graph user {UserId}", userId);
                result.Errors.Add($"Failed to process user {graphUser.DisplayName} ({userId}): {ex.Message}");
            }
        }

        // Step 5: Persist new users first so they get IDs for manager resolution
        if (usersToCreate.Count > 0)
        {
            await _userRepository.AddRangeAsync(usersToCreate);
            _logger.LogInformation("Created {Count} new users", usersToCreate.Count);
        }

        // Step 6: Resolve manager relationships
        // Reload all users to get IDs for newly created users
        var refreshedEntraIds = graphUsers.Select(u => u.Id!).ToList();
        var allDbUsers = await _userRepository.GetByEntraObjectIdsAsync(refreshedEntraIds);
        var dbUsersByEntraId = allDbUsers.ToDictionary(u => u.EntraObjectId);

        var managerUpdates = new List<User>();
        foreach (var graphUser in graphUsers)
        {
            try
            {
                var entraId = graphUser.Id!;
                if (!dbUsersByEntraId.TryGetValue(entraId, out var dbUser))
                    continue;

                if (managerMap.TryGetValue(entraId, out var managerEntraId) &&
                    dbUsersByEntraId.TryGetValue(managerEntraId, out var managerUser))
                {
                    if (dbUser.ManagerId != managerUser.Id)
                    {
                        dbUser.ManagerId = managerUser.Id;
                        dbUser.UpdatedAt = DateTime.UtcNow;
                        managerUpdates.Add(dbUser);
                    }
                }
                else if (dbUser.ManagerId is not null && !managerMap.ContainsKey(entraId))
                {
                    // Manager removed in AD — clear the relationship
                    dbUser.ManagerId = null;
                    dbUser.UpdatedAt = DateTime.UtcNow;
                    managerUpdates.Add(dbUser);
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to resolve manager for user {EntraId}", graphUser.Id);
                result.Errors.Add($"Failed to resolve manager for {graphUser.DisplayName}: {ex.Message}");
            }
        }

        // Step 7: Persist updates (profile changes + manager assignments)
        var allUpdates = usersToUpdate.Concat(managerUpdates)
            .GroupBy(u => u.Id)
            .Select(g => g.First())
            .ToList();

        if (allUpdates.Count > 0)
        {
            await _userRepository.BulkUpdateAsync(allUpdates);
            _logger.LogInformation("Updated {Count} existing users", allUpdates.Count);
        }

        result.Total = graphUsers.Count;

        _logger.LogInformation(
            "AD sync complete. Created: {Created}, Updated: {Updated}, Deactivated: {Deactivated}, Errors: {ErrorCount}",
            result.Created, result.Updated, result.Deactivated, result.Errors.Count);

        return result;
    }

    private async Task<List<Microsoft.Graph.Models.User>> FetchAllGraphUsersAsync(SyncResultDto result)
    {
        var allUsers = new List<Microsoft.Graph.Models.User>();

        try
        {
            var response = await _graphClient!.Users.GetAsync(config =>
            {
                config.QueryParameters.Select = UserSelectFields;
                config.QueryParameters.Top = 999;
                config.Headers.Add("ConsistencyLevel", "eventual");
            });

            if (response?.Value is not null)
                allUsers.AddRange(response.Value);

            // Handle pagination via @odata.nextLink
            while (response?.OdataNextLink is not null)
            {
                response = await _graphClient.Users
                    .WithUrl(response.OdataNextLink)
                    .GetAsync();

                if (response?.Value is not null)
                    allUsers.AddRange(response.Value);
            }
        }
        catch (ServiceException ex)
        {
            _logger.LogError(ex, "Failed to fetch users from Microsoft Graph");
            result.Errors.Add($"Graph API error fetching users: {ex.Message}");
        }

        return allUsers;
    }

    private async Task<Dictionary<string, string>> FetchManagerRelationshipsAsync(
        List<Microsoft.Graph.Models.User> graphUsers,
        SyncResultDto result)
    {
        // Maps user EntraObjectId → manager EntraObjectId
        var managerMap = new Dictionary<string, string>();

        foreach (var graphUser in graphUsers)
        {
            try
            {
                var manager = await _graphClient!.Users[graphUser.Id].Manager.GetAsync();
                if (manager is not null)
                {
                    managerMap[graphUser.Id!] = manager.Id!;
                }
            }
            catch (ServiceException ex) when (ex.ResponseStatusCode == 404)
            {
                // No manager assigned — this is expected for top-level users
            }
            catch (ServiceException ex)
            {
                _logger.LogWarning(ex, "Failed to fetch manager for user {UserId}", graphUser.Id);
                result.Errors.Add($"Failed to fetch manager for {graphUser.DisplayName}: {ex.Message}");
            }
        }

        _logger.LogInformation("Resolved {Count} manager relationships", managerMap.Count);
        return managerMap;
    }
}
