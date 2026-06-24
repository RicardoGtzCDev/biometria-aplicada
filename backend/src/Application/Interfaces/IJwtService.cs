namespace Application.Interfaces;

/// <summary>
/// Contract for JWT token generation.
/// </summary>
public interface IJwtService
{
    /// <summary>
    /// Generates a JWT token for the given user.
    /// </summary>
    /// <param name="userId">The user's ID (will be embedded as the 'sub' claim).</param>
    /// <param name="email">The user's email address (embedded as the 'email' claim).</param>
    /// <returns>A signed JWT token string.</returns>
    string GenerateToken(int userId, string email);
}
