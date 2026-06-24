using Domain.Entities;
using Domain.Enums;
using Xunit;

namespace Application.UnitTests.Domain;

public class TaskItemTests
{
    [Fact]
    public void TaskItem_DefaultPriority_IsThree()
    {
        var task = new TaskItem
        {
            Title = "Test",
            CreatedAt = DateTime.UtcNow,
            Status = TaskState.Pendiente,
        };

        Assert.Equal(3, task.Priority);
    }

    [Fact]
    public void TaskItem_DefaultIsDeleted_IsFalse()
    {
        var task = new TaskItem
        {
            Title = "Test",
            CreatedAt = DateTime.UtcNow,
            Status = TaskState.Pendiente,
        };

        Assert.False(task.IsDeleted);
    }

    [Fact]
    public void TaskItem_DeletedAt_IsNullByDefault()
    {
        var task = new TaskItem
        {
            Title = "Test",
            CreatedAt = DateTime.UtcNow,
            Status = TaskState.Pendiente,
        };

        Assert.Null(task.DeletedAt);
    }

    [Fact]
    public void TaskItem_NavigationCollections_AreInitialized()
    {
        var task = new TaskItem
        {
            Title = "Test",
            CreatedAt = DateTime.UtcNow,
            Status = TaskState.Pendiente,
        };

        Assert.NotNull(task.StateChanges);
        Assert.Empty(task.StateChanges);
    }
}
