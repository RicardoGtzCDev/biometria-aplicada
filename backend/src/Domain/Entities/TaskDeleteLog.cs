namespace Domain.Entities;

/// <summary>
/// Audit log for soft deletions.
/// Records when and by whom a task was soft-deleted.
/// </summary>
public class TaskDeleteLog
{
    /// <summary>Unique identifier for the deletion log record.</summary>
    public int Id { get; set; }

    /// <summary>Id of the task that was deleted.</summary>
    public int TaskId { get; set; }

    /// <summary>Timestamp when the task was soft-deleted.</summary>
    public DateTime DeletedAt { get; set; }

    /// <summary>Id of the user who deleted the task.</summary>
    public int DeletedByUserId { get; set; }

    /// <summary>Navigation property to the deleted task.</summary>
    public TaskItem? Task { get; set; }

    /// <summary>Navigation property to the user who deleted the task.</summary>
    public User? DeletedByUser { get; set; }
}
