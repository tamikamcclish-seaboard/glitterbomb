namespace ProjectIssueTracker.Core.Exceptions;

public sealed class ConcurrencyConflictException(string message) : Exception(message);
