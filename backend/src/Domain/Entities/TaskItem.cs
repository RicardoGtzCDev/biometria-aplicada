using Domain.Enums;

namespace Domain.Entities;

/// <summary>
/// Represents a task or incident in the system.
/// Named TaskItem to avoid conflict with System.Threading.Tasks.Task.
/// </summary>
public class TaskItem : BaseEntity
{
    /// <summary>Short descriptive title of the task.</summary>
    public required string Title { get; set; }

    /// <summary>Detailed description of the task. Optional.</summary>
    public string? Description { get; set; }

    /// <summary>Current lifecycle status of the task.</summary>
    public TaskState Status { get; set; }

    /// <summary>
    /// Priority level from 1 (highest) to 5 (lowest).
    /// Default: 3 (medium).
    /// </summary>
    public int Priority { get; set; } = 3;

    /// <summary>Timestamp of the last update to any field.</summary>
    public DateTime UpdatedAt { get; set; }

    /// <summary>
    /// Soft-delete flag. When true, the task is considered deleted
    /// but the record is preserved in the database.
    /// </summary>
    public bool IsDeleted { get; set; }

    /// <summary>Timestamp when the task was soft-deleted. Null if not deleted.</summary>
    public DateTime? DeletedAt { get; set; }

    /// <summary>Id of the user who created this task.</summary>
    public int CreatedByUserId { get; set; }

    /// <summary>Navigation property to the creating user.</summary>
    public User? CreatedByUser { get; set; }

    /// <summary>Navigation property: state change audit trail for this task.</summary>
    public ICollection<TaskStateChange> StateChanges { get; set; } = new List<TaskStateChange>();

    /// <summary>Navigation property: deletion audit log for this task.</summary>
    public TaskDeleteLog? DeleteLog { get; set; }
}
