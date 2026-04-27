namespace WorkCockpit.Api.Services;

/// <summary>
/// Server-authoritative state machine for Work Item status transitions.
/// Implemented as a static configuration dictionary (Open/Closed Principle).
/// </summary>
public static class StateMachine
{
    public static readonly IReadOnlyDictionary<string, string[]> AllowedTransitions =
        new Dictionary<string, string[]>(StringComparer.OrdinalIgnoreCase)
        {
            ["New"]       = ["Active", "Delegated", "Completed", "Cancelled"],
            ["Active"]    = ["Waiting", "Blocked", "On Hold", "Delegated", "Completed", "Cancelled"],
            ["Delegated"] = ["Waiting", "Blocked", "Active", "Completed", "Cancelled"],
            ["Waiting"]   = ["Active", "Delegated", "Blocked", "On Hold", "Completed", "Cancelled"],
            ["On Hold"]   = ["Active", "Delegated", "Waiting", "Completed", "Cancelled"],
            ["Blocked"]   = ["Active", "Delegated", "Waiting", "Completed", "Cancelled"]
        };

    public static readonly string[] ClockRunning = ["Active", "Delegated", "Blocked"];
    public static readonly string[] ClockPaused  = ["Waiting", "On Hold"];
    public static readonly string[] ClockStopped = ["New", "Completed", "Cancelled"];

    public static bool IsValidTransition(string fromStatus, string toStatus)
        => AllowedTransitions.TryGetValue(fromStatus, out var allowed)
           && allowed.Contains(toStatus, StringComparer.OrdinalIgnoreCase);

    public static bool IsTerminal(string status)
        => status.Equals("Completed", StringComparison.OrdinalIgnoreCase)
        || status.Equals("Cancelled", StringComparison.OrdinalIgnoreCase);
}
