namespace ProjectIssueTracker.Core.Exceptions;

public sealed class EntityNotFoundException(string message) : Exception(message);
