using System.ComponentModel.DataAnnotations;
using Application.Common;
using Domain.Enums;

namespace Application.DTOs.Tasks;

/// <summary>
/// Query parameters for filtering and paginating the task list.
/// </summary>
public class TaskListQuery
{
    [Range(1, int.MaxValue, ErrorMessage = "Page must be at least 1.")]
    public int Page { get; set; } = 1;

    [Range(1, ValidationConstants.MaxPageSize, ErrorMessage = "PageSize must be between 1 and 50.")]
    public int PageSize { get; set; } = ValidationConstants.DefaultPageSize;

    /// <summary>Filter by status label string (e.g. "Pendiente", "EnProgreso", "Completada").</summary>
    public string? Status { get; set; }

    /// <summary>Filter by numeric priority value (1-5).</summary>
    [Range(ValidationConstants.PriorityMin, ValidationConstants.PriorityMax,
        ErrorMessage = "Priority must be between 1 and 5.")]
    public int? Priority { get; set; }

    /// <summary>Partial text match on task title (case-insensitive).</summary>
    public string? Title { get; set; }
}
