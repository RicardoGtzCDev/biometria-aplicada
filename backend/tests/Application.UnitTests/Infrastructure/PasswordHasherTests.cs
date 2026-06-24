using Xunit;
using FluentAssertions;
using Infrastructure.Services;

namespace Application.UnitTests.Infrastructure;

public class PasswordHasherTests
{
    private readonly PasswordHasher _sut = new();

    [Fact]
    public void Hash_SamePasswordTwice_ProducesDifferentHashes()
    {
        var password = "SecurePass1!";

        var hash1 = _sut.Hash(password);
        var hash2 = _sut.Hash(password);

        hash1.Should().NotBe(hash2);
    }

    [Fact]
    public void Hash_ValidPassword_ReturnsBcryptHash()
    {
        var hash = _sut.Hash("TestPassword1!");

        hash.Should().StartWith("$2"); // BCrypt prefix
        hash.Length.Should().Be(60);
    }

    [Fact]
    public void Verify_CorrectPassword_ReturnsTrue()
    {
        var password = "MySecureP@ss1!";
        var hash = _sut.Hash(password);

        _sut.Verify(password, hash).Should().BeTrue();
    }

    [Fact]
    public void Verify_WrongPassword_ReturnsFalse()
    {
        var hash = _sut.Hash("CorrectPassword1!");

        _sut.Verify("WrongPassword1!", hash).Should().BeFalse();
    }

    [Fact]
    public void Verify_EmptyPasswordAgainstHash_ReturnsFalse()
    {
        var hash = _sut.Hash("RealPassword1!");
        _sut.Verify("", hash).Should().BeFalse();
    }
}
