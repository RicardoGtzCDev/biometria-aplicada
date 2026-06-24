using System.ComponentModel.DataAnnotations;
using Application.Common;
using Domain.Enums;

namespace Application.DTOs.Tasks;

/// <summary>
/// Request payload for updating an existing task.
/// All fields are optional — only provided fields are updated.
/// </summary>
public class UpdateTaskDto
{
    [MaxLength(ValidationConstants.TitleMaxLength,
        ErrorMessage = "Title cannot exceed 200 characters.")]
    public string? Title { get; set; }

    [MaxLength(ValidationConstants.DescriptionMaxLength,
        ErrorMessage = "Description cannot exceed 2000 characters.")]
    public string? Description { get; set; }

    public TaskState? Status { get; set; }

    [Range(ValidationConstants.PriorityMin, ValidationConstants.PriorityMax,
        ErrorMessage = "Priority must be between 1 and 5.")]
    public int? Priority { get; set; }
}
