namespace ProjectIssueTracker.Core.Exceptions;

public sealed class FileSizeExceededException(string message) : Exception(message);
