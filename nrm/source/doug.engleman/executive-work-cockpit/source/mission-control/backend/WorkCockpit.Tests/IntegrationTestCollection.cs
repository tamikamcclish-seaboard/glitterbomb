namespace WorkCockpit.Tests;

/// <summary>
/// Declares a shared xUnit collection so all integration test classes
/// share ONE TestWebApplicationFactory instance (and therefore one Serilog
/// bootstrap logger) instead of each creating their own.
/// </summary>
[CollectionDefinition("Integration")]
public class IntegrationTestCollection : ICollectionFixture<TestWebApplicationFactory> { }
