namespace Domain.Entities;

/// <summary>
/// Base class for all domain entities. Provides common audit fields.
/// </summary>
public abstract class BaseEntity
{
    /// <summary>Unique identifier for the entity.</summary>
    public int Id { get; set; }

    /// <summary>Timestamp when the entity was created.</summary>
    public DateTime CreatedAt { get; set; }
}
