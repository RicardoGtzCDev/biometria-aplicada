using System.ComponentModel.DataAnnotations;
using Application.Common;

namespace Application.DTOs.Tasks;

/// <summary>
/// Request payload for creating a new task.
/// Priority defaults to 3 (medium) when not provided.
/// </summary>
public class CreateTaskDto
{
    [Required(ErrorMessage = "Title is required.")]
    [MaxLength(ValidationConstants.TitleMaxLength,
        ErrorMessage = "Title cannot exceed 200 characters.")]
    public required string Title { get; set; }

    [MaxLength(ValidationConstants.DescriptionMaxLength,
        ErrorMessage = "Description cannot exceed 2000 characters.")]
    public string? Description { get; set; }

    [Range(ValidationConstants.PriorityMin, ValidationConstants.PriorityMax,
        ErrorMessage = "Priority must be between 1 and 5.")]
    public int Priority { get; set; } = ValidationConstants.PriorityDefault;
}
