using Domain.Entities;

namespace Application.Interfaces;

/// <summary>
/// Repository contract for User persistence operations.
/// </summary>
public interface IUserRepository
{
    /// <summary>Gets a user by their numeric identifier.</summary>
    Task<User?> GetByIdAsync(int id, CancellationToken ct = default);

    /// <summary>Gets a user by email address.</summary>
    Task<User?> GetByEmailAsync(string email, CancellationToken ct = default);

    /// <summary>Creates a new user and returns the persisted entity.</summary>
    Task<User> CreateAsync(User user, CancellationToken ct = default);
}
