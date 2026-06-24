using Application.DTOs.Tasks;
using Domain.Entities;

namespace Application.Services;

/// <summary>
/// Maps domain entities to response DTOs.
/// </summary>
public static class TaskMapper
{
    public static TaskResponseDto ToDto(TaskItem task)
    {
        return new TaskResponseDto
        {
            Id = task.Id,
            Title = task.Title,
            Description = task.Description,
            Status = task.Status.ToString(),
            Priority = task.Priority,
            CreatedAt = task.CreatedAt,
            UpdatedAt = task.UpdatedAt,
            CreatedByUserId = task.CreatedByUserId,
        };
    }
}
