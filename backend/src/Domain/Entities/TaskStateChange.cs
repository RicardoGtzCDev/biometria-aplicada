using Domain.Enums;

namespace Domain.Entities;

/// <summary>
/// Audit log for every status change on a task.
/// Records the old and new status, when the change occurred,
/// and which user triggered it.
/// </summary>
public class TaskStateChange
{
    /// <summary>Unique identifier for the state change record.</summary>
    public int Id { get; set; }

    /// <summary>Id of the task whose status changed.</summary>
    public int TaskId { get; set; }

    /// <summary>Status before the change. Null for newly created tasks.</summary>
    public TaskState? OldStatus { get; set; }

    /// <summary>Status after the change.</summary>
    public TaskState NewStatus { get; set; }

    /// <summary>Timestamp when the status changed.</summary>
    public DateTime ChangedAt { get; set; }

    /// <summary>Id of the user who triggered the status change.</summary>
    public int ChangedByUserId { get; set; }

    /// <summary>Navigation property to the task.</summary>
    public TaskItem? Task { get; set; }

    /// <summary>Navigation property to the user who triggered the change.</summary>
    public User? ChangedByUser { get; set; }
}
