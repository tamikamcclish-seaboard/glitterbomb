using WorkCockpit.Api.Services;

namespace WorkCockpit.Tests;

public class StateMachineTests
{
    // ── Valid transitions ─────────────────────────────────────────────────

    [Theory]
    // From New
    [InlineData("New",       "Active",    true)]
    [InlineData("New",       "Delegated", true)]
    [InlineData("New",       "Completed", true)]
    [InlineData("New",       "Cancelled", true)]
    // From Active
    [InlineData("Active",    "Waiting",   true)]
    [InlineData("Active",    "Blocked",   true)]
    [InlineData("Active",    "On Hold",   true)]
    [InlineData("Active",    "Delegated", true)]
    [InlineData("Active",    "Completed", true)]
    [InlineData("Active",    "Cancelled", true)]
    // From Delegated
    [InlineData("Delegated", "Waiting",   true)]
    [InlineData("Delegated", "Blocked",   true)]
    [InlineData("Delegated", "Active",    true)]
    [InlineData("Delegated", "Completed", true)]
    [InlineData("Delegated", "Cancelled", true)]
    // From Waiting
    [InlineData("Waiting",   "Active",    true)]
    [InlineData("Waiting",   "Delegated", true)]
    [InlineData("Waiting",   "Blocked",   true)]
    [InlineData("Waiting",   "On Hold",   true)]
    [InlineData("Waiting",   "Completed", true)]
    [InlineData("Waiting",   "Cancelled", true)]
    // From On Hold
    [InlineData("On Hold",   "Active",    true)]
    [InlineData("On Hold",   "Delegated", true)]
    [InlineData("On Hold",   "Waiting",   true)]
    [InlineData("On Hold",   "Completed", true)]
    [InlineData("On Hold",   "Cancelled", true)]
    // From Blocked
    [InlineData("Blocked",   "Active",    true)]
    [InlineData("Blocked",   "Delegated", true)]
    [InlineData("Blocked",   "Waiting",   true)]
    [InlineData("Blocked",   "Completed", true)]
    [InlineData("Blocked",   "Cancelled", true)]
    // ── Invalid transitions ──────────────────────────────────────────────
    // Self-transitions
    [InlineData("New",       "New",       false)]
    [InlineData("Active",    "Active",    false)]
    [InlineData("Delegated", "Delegated", false)]
    [InlineData("Waiting",   "Waiting",   false)]
    [InlineData("On Hold",   "On Hold",   false)]
    [InlineData("Blocked",   "Blocked",   false)]
    [InlineData("Completed", "Completed", false)]
    [InlineData("Cancelled", "Cancelled", false)]
    // New cannot go to paused/blocked states
    [InlineData("New",       "Waiting",   false)]
    [InlineData("New",       "Blocked",   false)]
    [InlineData("New",       "On Hold",   false)]
    // Active cannot go backwards to New
    [InlineData("Active",    "New",       false)]
    // Delegated cannot go to On Hold directly
    [InlineData("Delegated", "On Hold",   false)]
    [InlineData("Delegated", "New",       false)]
    // On Hold cannot go to Blocked directly
    [InlineData("On Hold",   "Blocked",   false)]
    [InlineData("On Hold",   "New",       false)]
    // Blocked cannot go to On Hold directly
    [InlineData("Blocked",   "On Hold",   false)]
    [InlineData("Blocked",   "New",       false)]
    // Terminal states cannot transition
    [InlineData("Completed", "New",       false)]
    [InlineData("Completed", "Active",    false)]
    [InlineData("Completed", "Delegated", false)]
    [InlineData("Completed", "Blocked",   false)]
    [InlineData("Completed", "On Hold",   false)]
    [InlineData("Completed", "Waiting",   false)]
    [InlineData("Completed", "Cancelled", false)]
    [InlineData("Cancelled", "New",       false)]
    [InlineData("Cancelled", "Active",    false)]
    [InlineData("Cancelled", "Delegated", false)]
    [InlineData("Cancelled", "Blocked",   false)]
    [InlineData("Cancelled", "On Hold",   false)]
    [InlineData("Cancelled", "Waiting",   false)]
    [InlineData("Cancelled", "Completed", false)]
    // Waiting cannot go to New
    [InlineData("Waiting",   "New",       false)]
    public void IsValidTransition_ReturnsExpected(string from, string to, bool expected)
    {
        Assert.Equal(expected, StateMachine.IsValidTransition(from, to));
    }

    [Theory]
    [InlineData("Completed", true)]
    [InlineData("Cancelled",  true)]
    [InlineData("New",        false)]
    [InlineData("Active",     false)]
    [InlineData("Delegated",  false)]
    [InlineData("Blocked",    false)]
    [InlineData("On Hold",    false)]
    [InlineData("Waiting",    false)]
    public void IsTerminal_ReturnsExpected(string status, bool expected)
    {
        Assert.Equal(expected, StateMachine.IsTerminal(status));
    }

    [Theory]
    [InlineData("Active",    true)]
    [InlineData("Delegated", true)]
    [InlineData("Blocked",   true)]
    [InlineData("New",       false)]
    [InlineData("Waiting",   false)]
    [InlineData("On Hold",   false)]
    [InlineData("Completed", false)]
    [InlineData("Cancelled", false)]
    public void ClockRunning_ContainsExpected(string status, bool expected)
    {
        Assert.Equal(expected, StateMachine.ClockRunning.Contains(status));
    }
}
