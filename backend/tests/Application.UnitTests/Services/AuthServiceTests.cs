using Xunit;
using Application.DTOs.Auth;
using Application.Exceptions;
using Application.Interfaces;
using Application.Services;
using Domain.Entities;
using FluentAssertions;
using Moq;

namespace Application.UnitTests.Services;

public class AuthServiceTests
{
    private readonly Mock<IUserRepository> _userRepo = new();
    private readonly Mock<IPasswordHasher> _passwordHasher = new();
    private readonly Mock<IJwtService> _jwtService = new();
    private readonly AuthService _authService;

    public AuthServiceTests()
    {
        _authService = new AuthService(
            _userRepo.Object,
            _passwordHasher.Object,
            _jwtService.Object);
    }

    // ─── RegisterAsync ───────────────────────────────────────────────────────

    [Fact]
    public async Task RegisterAsync_ValidRequest_CreatesUserAndReturnsIt()
    {
        // Arrange
        var dto = new RegisterDto { Email = "test@example.com", Password = "SecurePass1!" };
        _userRepo.Setup(r => r.GetByEmailAsync(dto.Email, It.IsAny<CancellationToken>()))
                 .ReturnsAsync((User?)null);
        _passwordHasher.Setup(h => h.Hash(dto.Password))
                       .Returns("hashed_password");
        _userRepo.Setup(r => r.CreateAsync(It.IsAny<User>(), It.IsAny<CancellationToken>()))
                 .ReturnsAsync((User u, CancellationToken _) => { u.Id = 42; return u; });

        // Act
        var result = await _authService.RegisterAsync(dto);

        // Assert
        result.Email.Should().Be(dto.Email);
        result.PasswordHash.Should().Be("hashed_password");
        result.Id.Should().Be(42);
        _userRepo.Verify(r => r.CreateAsync(It.Is<User>(u => u.Email == dto.Email),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task RegisterAsync_DuplicateEmail_ThrowsConflictException()
    {
        // Arrange
        var dto = new RegisterDto { Email = "existing@example.com", Password = "SecurePass1!" };
        var existing = new User { Id = 1, Email = dto.Email, PasswordHash = "hash" };
        _userRepo.Setup(r => r.GetByEmailAsync(dto.Email, It.IsAny<CancellationToken>()))
                 .ReturnsAsync(existing);

        // Act
        var act = () => _authService.RegisterAsync(dto);

        // Assert
        await act.Should().ThrowAsync<ConflictException>()
                         .WithMessage("*email*already*exists*");
        _userRepo.Verify(r => r.CreateAsync(It.IsAny<User>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    // ─── LoginAsync ─────────────────────────────────────────────────────────

    [Fact]
    public async Task LoginAsync_ValidCredentials_ReturnsJwtToken()
    {
        // Arrange
        var dto = new LoginDto { Email = "test@example.com", Password = "SecurePass1!" };
        var user = new User { Id = 5, Email = dto.Email, PasswordHash = "stored_hash" };
        _userRepo.Setup(r => r.GetByEmailAsync(dto.Email, It.IsAny<CancellationToken>()))
                 .ReturnsAsync(user);
        _passwordHasher.Setup(h => h.Verify(dto.Password, user.PasswordHash))
                       .Returns(true);
        _jwtService.Setup(j => j.GenerateToken(user.Id, user.Email))
                   .Returns("jwt_token_here");

        // Act
        var result = await _authService.LoginAsync(dto);

        // Assert
        result.Token.Should().Be("jwt_token_here");
        result.ExpiresAt.Should().BeCloseTo(DateTime.UtcNow.AddHours(24), TimeSpan.FromMinutes(1));
    }

    [Fact]
    public async Task LoginAsync_WrongPassword_ThrowsUnauthorizedException()
    {
        // Arrange
        var dto = new LoginDto { Email = "test@example.com", Password = "WrongPassword!" };
        var user = new User { Id = 5, Email = dto.Email, PasswordHash = "stored_hash" };
        _userRepo.Setup(r => r.GetByEmailAsync(dto.Email, It.IsAny<CancellationToken>()))
                 .ReturnsAsync(user);
        _passwordHasher.Setup(h => h.Verify(dto.Password, user.PasswordHash))
                       .Returns(false);

        // Act
        var act = () => _authService.LoginAsync(dto);

        // Assert
        await act.Should().ThrowAsync<UnauthorizedException>()
                         .WithMessage("*Invalid*password*");
    }

    [Fact]
    public async Task LoginAsync_UserNotFound_ThrowsUnauthorizedException()
    {
        // Arrange
        var dto = new LoginDto { Email = "nobody@example.com", Password = "any" };
        _userRepo.Setup(r => r.GetByEmailAsync(dto.Email, It.IsAny<CancellationToken>()))
                 .ReturnsAsync((User?)null);

        // Act
        var act = () => _authService.LoginAsync(dto);

        // Assert
        await act.Should().ThrowAsync<UnauthorizedException>()
                         .WithMessage("*Invalid*email*password*");
    }
}
