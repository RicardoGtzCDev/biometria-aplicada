using Domain.Enums;

namespace Application.DTOs.Tasks;

/// <summary>
/// Response payload for a single task.
/// </summary>
public class TaskResponseDto
{
    public int Id { get; set; }
    public required string Title { get; set; }
    public string? Description { get; set; }

    /// <summary>Status label string (e.g. "Pendiente", "EnProgreso", "Completada").</summary>
    public required string Status { get; set; }

    /// <summary>Numeric priority value (1-5).</summary>
    public int Priority { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int CreatedByUserId { get; set; }
}
