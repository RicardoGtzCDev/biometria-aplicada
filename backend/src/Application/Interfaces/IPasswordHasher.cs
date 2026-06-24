namespace Application.Interfaces;

/// <summary>
/// Contract for password hashing and verification.
/// </summary>
public interface IPasswordHasher
{
    /// <summary>Hashes a plain-text password. The plain text is never stored.</summary>
    string Hash(string plainTextPassword);

    /// <summary>Verifies a plain-text password against a stored hash.</summary>
    bool Verify(string plainTextPassword, string hashedPassword);
}
