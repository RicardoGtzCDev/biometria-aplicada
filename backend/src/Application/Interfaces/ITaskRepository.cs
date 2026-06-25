using Application.Common;
using Application.DTOs.Tasks;
using Domain.Entities;
using Domain.Enums;

namespace Application.Interfaces;

/// <summary>
/// Repository contract for TaskItem persistence operations.
/// </summary>
public interface ITaskRepository
{
    /// <summary>Creates a new task and returns the persisted entity.</summary>
    Task<TaskItem> CreateAsync(TaskItem task, CancellationToken ct = default);

    /// <summary>Gets a single task by ID. Returns null if not found or soft-deleted.</summary>
    Task<TaskItem?> GetByIdAsync(int id, CancellationToken ct = default);

    /// <summary>
    /// Gets paginated, filtered tasks for a specific user.
    /// Soft-deleted tasks (IsDeleted = true) are excluded.
    /// </summary>
    Task<PagedResult<TaskItem>> GetAllAsync(
        TaskListQuery query,
        int userId,
        CancellationToken ct = default);

    /// <summary>Updates an existing task entity.</summary>
    Task UpdateAsync(TaskItem task, CancellationToken ct = default);

    /// <summary>Adds a task state change audit record.</summary>
    Task AddStateChangeAsync(TaskStateChange stateChange, CancellationToken ct = default);

    /// <summary>Adds a task deletion log record.</summary>
    Task AddDeleteLogAsync(TaskDeleteLog deleteLog, CancellationToken ct = default);
}
