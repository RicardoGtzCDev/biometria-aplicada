namespace Domain.Enums;

/// <summary>
/// Represents the lifecycle status of a task.
/// Named TaskState to avoid conflict with System.Threading.Tasks.TaskStatus.
/// </summary>
public enum TaskState
{
    /// <summary>Task has been created but work has not started.</summary>
    Pendiente = 0,

    /// <summary>Work on the task is in progress.</summary>
    EnProgreso = 1,

    /// <summary>Task has been completed.</summary>
    Completada = 2,
}
