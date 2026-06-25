using Application.Common;
using Application.DTOs.Tasks;
using Application.Exceptions;
using Application.Interfaces;
using Domain.Entities;
using Domain.Enums;

namespace Application.Services;

/// <summary>
/// Application service handling task management operations.
/// </summary>
public class TaskService
{
    private readonly ITaskRepository _taskRepository;

    public TaskService(ITaskRepository taskRepository)
    {
        _taskRepository = taskRepository;
    }

    /// <summary>
    /// Creates a new task with default status (Pendiente) and priority (3).
    /// </summary>
    public async Task<TaskResponseDto> CreateAsync(
        CreateTaskDto dto,
        int userId,
        CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(dto.Title))
        {
            throw new ArgumentException("Title is required.");
        }

        var task = new TaskItem
        {
            Title = dto.Title.Trim(),
            Description = dto.Description?.Trim(),
            Status = TaskState.Pendiente,
            Priority = dto.Priority,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
            CreatedByUserId = userId,
            IsDeleted = false,
        };

        var created = await _taskRepository.CreateAsync(task, ct);
        return TaskMapper.ToDto(created);
    }

    /// <summary>
    /// Gets a single task by ID. Throws NotFoundException if not found,
    /// soft-deleted, or not owned by the requesting user.
    /// </summary>
    public async Task<TaskResponseDto> GetByIdAsync(int id, int userId, CancellationToken ct = default)
    {
        var task = await _taskRepository.GetByIdAsync(id, ct);
        if (task is null)
        {
            throw new NotFoundException($"Task with ID {id} was not found.");
        }
        if (task.CreatedByUserId != userId)
        {
            throw new NotFoundException($"Task with ID {id} was not found.");
        }
        return TaskMapper.ToDto(task);
    }

    /// <summary>
    /// Gets a paginated, filterable list of tasks created by the specified user.
    /// Excludes soft-deleted tasks.
    /// </summary>
    public async Task<PagedResult<TaskResponseDto>> GetAllAsync(
        TaskListQuery query,
        int userId,
        CancellationToken ct = default)
    {
        var result = await _taskRepository.GetAllAsync(query, userId, ct);

        return new PagedResult<TaskResponseDto>
        {
            Items = result.Items.Select(TaskMapper.ToDto).ToList(),
            TotalCount = result.TotalCount,
            Page = result.Page,
            PageSize = result.PageSize,
        };
    }

    /// <summary>
    /// Updates an existing task. If status changes, a TaskStateChange record is created.
    /// </summary>
    public async Task<TaskResponseDto> UpdateAsync(
        int id,
        UpdateTaskDto dto,
        int userId,
        CancellationToken ct = default)
    {
        var task = await _taskRepository.GetByIdAsync(id, ct);
        if (task is null)
        {
            throw new NotFoundException($"Task with ID {id} was not found.");
        }
        if (task.CreatedByUserId != userId)
        {
            throw new NotFoundException($"Task with ID {id} was not found.");
        }

        var oldStatus = task.Status;

        if (dto.Title is not null)
        {
            task.Title = dto.Title.Trim();
        }
        if (dto.Description is not null)
        {
            task.Description = dto.Description.Trim();
        }
        if (dto.Priority.HasValue)
        {
            task.Priority = dto.Priority.Value;
        }
        if (dto.Status.HasValue)
        {
            task.Status = dto.Status.Value;
        }

        task.UpdatedAt = DateTime.UtcNow;

        // Log status change if it actually changed
        if (dto.Status.HasValue && oldStatus != dto.Status.Value)
        {
            var stateChange = new TaskStateChange
            {
                TaskId = task.Id,
                OldStatus = oldStatus,
                NewStatus = dto.Status.Value,
                ChangedAt = DateTime.UtcNow,
                ChangedByUserId = userId,
            };
            await _taskRepository.AddStateChangeAsync(stateChange, ct);
        }

        await _taskRepository.UpdateAsync(task, ct);
        return TaskMapper.ToDto(task);
    }

    /// <summary>
    /// Soft-deletes a task. Sets IsDeleted = true, DeletedAt = now(),
    /// and creates a TaskDeleteLog record.
    /// </summary>
    public async Task DeleteAsync(int id, int userId, CancellationToken ct = default)
    {
        var task = await _taskRepository.GetByIdAsync(id, ct);
        if (task is null)
        {
            throw new NotFoundException($"Task with ID {id} was not found.");
        }
        if (task.CreatedByUserId != userId)
        {
            throw new NotFoundException($"Task with ID {id} was not found.");
        }

        task.IsDeleted = true;
        task.DeletedAt = DateTime.UtcNow;
        task.UpdatedAt = DateTime.UtcNow;

        var deleteLog = new TaskDeleteLog
        {
            TaskId = task.Id,
            DeletedAt = DateTime.UtcNow,
            DeletedByUserId = userId,
        };

        await _taskRepository.AddDeleteLogAsync(deleteLog, ct);
        await _taskRepository.UpdateAsync(task, ct);
    }
}
