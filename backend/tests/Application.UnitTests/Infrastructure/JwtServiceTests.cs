using Xunit;
using FluentAssertions;
using Infrastructure.Services;
using System.IdentityModel.Tokens.Jwt;

namespace Application.UnitTests.Infrastructure;

public class JwtServiceTests
{
    private const string Secret = "this_is_a_very_long_secret_key_for_testing_only_min32chars";
    private const string Issuer = "TestIssuer";
    private const string Audience = "TestAudience";

    private readonly JwtService _sut = new(Secret, Issuer, Audience);

    [Fact]
    public void GenerateToken_ValidInput_ReturnsNonEmptyToken()
    {
        var token = _sut.GenerateToken(userId: 1, email: "user@test.com");

        token.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public void GenerateToken_ValidInput_TokenContainsCorrectClaims()
    {
        var token = _sut.GenerateToken(userId: 42, email: "user@test.com");
        var handler = new JwtSecurityTokenHandler();
        var jwt = handler.ReadJwtToken(token);

        jwt.Claims.Should().Contain(c => c.Type == "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress" && c.Value == "user@test.com");
        jwt.Issuer.Should().Be(Issuer);
        jwt.Audiences.Should().Contain(Audience);
    }

    [Fact]
    public void GenerateToken_ValidInput_TokenExpiresInFuture()
    {
        var before = DateTime.UtcNow;
        var token = _sut.GenerateToken(userId: 1, email: "user@test.com");
        var handler = new JwtSecurityTokenHandler();
        var jwt = handler.ReadJwtToken(token);

        jwt.ValidTo.Should().BeAfter(before.AddHours(23));
        jwt.ValidTo.Should().BeBefore(before.AddHours(25));
    }
}
