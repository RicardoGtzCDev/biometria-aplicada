using System.Security.Claims;
using Application.DTOs.Auth;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;

namespace Application.Services;

/// <summary>
/// Application service handling user authentication operations.
/// </summary>
public class AuthService
{
    private readonly IUserRepository _userRepository;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtService _jwtService;

    public AuthService(
        IUserRepository userRepository,
        IPasswordHasher passwordHasher,
        IJwtService jwtService)
    {
        _userRepository = userRepository;
        _passwordHasher = passwordHasher;
        _jwtService = jwtService;
    }

    /// <summary>
    /// Registers a new user. Throws ConflictException if the email already exists.
    /// </summary>
    public async Task<User> RegisterAsync(RegisterDto dto, CancellationToken ct = default)
    {
        var existing = await _userRepository.GetByEmailAsync(dto.Email, ct);
        if (existing is not null)
        {
            throw new ConflictException("A user with this email already exists.");
        }

        var user = new User
        {
            Email = dto.Email,
            PasswordHash = _passwordHasher.Hash(dto.Password),
            CreatedAt = DateTime.UtcNow,
        };

        return await _userRepository.CreateAsync(user, ct);
    }

    /// <summary>
    /// Authenticates a user with email and password.
    /// Throws UnauthorizedException if credentials are invalid.
    /// </summary>
    public async Task<AuthResponseDto> LoginAsync(LoginDto dto, CancellationToken ct = default)
    {
        var user = await _userRepository.GetByEmailAsync(dto.Email, ct);
        if (user is null)
        {
            throw new UnauthorizedException("Invalid email or password.");
        }

        if (!_passwordHasher.Verify(dto.Password, user.PasswordHash))
        {
            throw new UnauthorizedException("Invalid email or password.");
        }

        var token = _jwtService.GenerateToken(user.Id, user.Email);
        var expiresAt = DateTime.UtcNow.AddHours(24);

        return new AuthResponseDto
        {
            Token = token,
            ExpiresAt = expiresAt,
        };
    }

    public async Task<object> GetCurrentUserAsync(ClaimsPrincipal principal, CancellationToken ct = default)
    {
        var userIdClaim = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? principal.FindFirst("sub")?.Value;

        if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
        {
            throw new UnauthorizedException("Invalid token.");
        }

        var user = await _userRepository.GetByIdAsync(userId, ct);
        if (user is null)
        {
            throw new UnauthorizedException("User not found.");
        }

        return new { user.Id, user.Email, user.CreatedAt };
    }
}
