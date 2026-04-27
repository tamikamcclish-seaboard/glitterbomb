using Award.Api.Auth;
using FluentAssertions;

namespace Award.Api.Tests.Auth;

public class TokenServiceTests
{
    private const string TestSigningKey = "test-signing-key-for-unit-tests";

    [Fact]
    public void GenerateToken_ReturnsNonEmptyString()
    {
        var token = TokenService.GenerateToken(1, 100, TestSigningKey);

        token.Should().NotBeNullOrEmpty();
        token.Length.Should().BeGreaterThan(10);
    }

    [Fact]
    public void GenerateToken_ProducesUniqueTokens()
    {
        var token1 = TokenService.GenerateToken(1, 100, TestSigningKey);
        var token2 = TokenService.GenerateToken(1, 100, TestSigningKey);

        token1.Should().NotBe(token2);
    }

    [Fact]
    public void ValidateTokenFormat_ValidToken_ReturnsTrue()
    {
        var token = TokenService.GenerateToken(42, 200, TestSigningKey);

        var result = TokenService.ValidateTokenFormat(token, TestSigningKey);

        result.Should().BeTrue();
    }

    [Fact]
    public void ValidateTokenFormat_TamperedToken_ReturnsFalse()
    {
        var token = TokenService.GenerateToken(42, 200, TestSigningKey);
        // Tamper with the token
        var tampered = token[..^3] + "abc";

        var result = TokenService.ValidateTokenFormat(tampered, TestSigningKey);

        result.Should().BeFalse();
    }

    [Fact]
    public void ValidateTokenFormat_WrongKey_ReturnsFalse()
    {
        var token = TokenService.GenerateToken(42, 200, TestSigningKey);

        var result = TokenService.ValidateTokenFormat(token, "wrong-key");

        result.Should().BeFalse();
    }

    [Fact]
    public void ValidateTokenFormat_GarbageInput_ReturnsFalse()
    {
        var result = TokenService.ValidateTokenFormat("not-a-real-token", TestSigningKey);

        result.Should().BeFalse();
    }

    [Fact]
    public void ValidateTokenFormat_EmptyString_ReturnsFalse()
    {
        var result = TokenService.ValidateTokenFormat("", TestSigningKey);

        result.Should().BeFalse();
    }

    [Fact]
    public void GenerateToken_UrlSafe_NoSpecialChars()
    {
        // Generate many tokens to check URL safety
        for (int i = 0; i < 50; i++)
        {
            var token = TokenService.GenerateToken(i, i * 10, TestSigningKey);
            token.Should().NotContain("+");
            token.Should().NotContain("/");
            token.Should().NotContain("=");
        }
    }
}
