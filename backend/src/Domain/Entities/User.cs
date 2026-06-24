namespace Domain.Entities;

/// <summary>
/// Represents an authenticated user of the system.
/// </summary>
public class User : BaseEntity
{
    /// <summary>Unique email address used for authentication.</summary>
    public required string Email { get; set; }

    /// <summary>BCrypt hash of the user's password. Plain text is never stored.</summary>
    public required string PasswordHash { get; set; }

    /// <summary>Navigation property: tasks created by this user.</summary>
    public ICollection<TaskItem> Tasks { get; set; } = new List<TaskItem>();
}
