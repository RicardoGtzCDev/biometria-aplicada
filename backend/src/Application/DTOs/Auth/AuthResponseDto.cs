namespace Application.DTOs.Auth;

/// <summary>
/// Response payload returned after successful authentication.
/// </summary>
public class AuthResponseDto
{
    /// <summary>JWT token string.</summary>
    public required string Token { get; set; }

    /// <summary>UTC timestamp when the token expires.</summary>
    public required DateTime ExpiresAt { get; set; }
}
