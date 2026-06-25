using Xunit;
using Application.Common;
using Application.DTOs.Tasks;
using Application.Exceptions;
using Application.Interfaces;
using Application.Services;
using Domain.Entities;
using Domain.Enums;
using FluentAssertions;
using Moq;

namespace Application.UnitTests.Services;

public class TaskServiceTests
{
    private readonly Mock<ITaskRepository> _taskRepo = new();
    private readonly TaskService _taskService;
    private const int UserId = 1;

    public TaskServiceTests()
    {
        _taskService = new TaskService(_taskRepo.Object);
    }

    // ─── CreateAsync ─────────────────────────────────────────────────────────

    [Fact]
    public async Task CreateAsync_ValidTask_ReturnsTaskWithDefaults()
    {
        // Arrange
        var dto = new CreateTaskDto { Title = "Test task", Description = "Details", Priority = 3 };
        _taskRepo.Setup(r => r.CreateAsync(It.IsAny<TaskItem>(), It.IsAny<CancellationToken>()))
                 .ReturnsAsync((TaskItem t, CancellationToken _) =>
                     new TaskItem
                     {
                         Id = 1,
                         Title = t.Title,
                         Description = t.Description,
                         Status = t.Status,
                         Priority = t.Priority,
                         CreatedAt = DateTime.UtcNow,
                         UpdatedAt = DateTime.UtcNow,
                         CreatedByUserId = UserId,
                     });

        // Act
        var result = await _taskService.CreateAsync(dto, UserId);

        // Assert
        result.Title.Should().Be("Test task");
        result.Description.Should().Be("Details");
        result.Status.Should().Be(nameof(TaskState.Pendiente));
        result.Priority.Should().Be(3);
        result.CreatedByUserId.Should().Be(UserId);
    }

    [Fact]
    public async Task CreateAsync_EmptyTitle_ThrowsArgumentException()
    {
        var dto = new CreateTaskDto { Title = "   ", Priority = 3 };

        var act = () => _taskService.CreateAsync(dto, UserId);

        await act.Should().ThrowAsync<ArgumentException>()
                        .WithMessage("*Title*required*");
    }

    [Fact]
    public async Task CreateAsync_NoDescription_SetsDescriptionToNull()
    {
        var dto = new CreateTaskDto { Title = "Title only" };
        _taskRepo.Setup(r => r.CreateAsync(It.IsAny<TaskItem>(), It.IsAny<CancellationToken>()))
                 .ReturnsAsync((TaskItem t, CancellationToken _) =>
                     new TaskItem { Id = 1, Title = t.Title, Status = t.Status, CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow, CreatedByUserId = UserId });

        var result = await _taskService.CreateAsync(dto, UserId);

        result.Description.Should().BeNull();
    }

    // ─── GetByIdAsync ───────────────────────────────────────────────────────

    [Fact]
    public async Task GetByIdAsync_ExistingTask_ReturnsDto()
    {
        var task = CreateTestTask(id: 5, title: "Find me");
        _taskRepo.Setup(r => r.GetByIdAsync(5, It.IsAny<CancellationToken>()))
                 .ReturnsAsync(task);

        var result = await _taskService.GetByIdAsync(5, UserId);

        result.Id.Should().Be(5);
        result.Title.Should().Be("Find me");
    }

    [Fact]
    public async Task GetByIdAsync_NotFound_ThrowsNotFoundException()
    {
        _taskRepo.Setup(r => r.GetByIdAsync(999, It.IsAny<CancellationToken>()))
                 .ReturnsAsync((TaskItem?)null);

        var act = () => _taskService.GetByIdAsync(999, UserId);

        await act.Should().ThrowAsync<NotFoundException>()
                        .WithMessage("*999*not found*");
    }

    [Fact]
    public async Task GetByIdAsync_WrongUser_ThrowsNotFoundException()
    {
        var task = CreateTestTask(id: 5, createdByUserId: 999);
        _taskRepo.Setup(r => r.GetByIdAsync(5, It.IsAny<CancellationToken>()))
                 .ReturnsAsync(task);

        var act = () => _taskService.GetByIdAsync(5, UserId);

        await act.Should().ThrowAsync<NotFoundException>()
                        .WithMessage("*5*not found*");
    }

    // ─── GetAllAsync ─────────────────────────────────────────────────────────

    [Fact]
    public async Task GetAllAsync_ReturnsPagedResultWithDtos()
    {
        var tasks = new List<TaskItem>
        {
            CreateTestTask(id: 1, title: "Task A"),
            CreateTestTask(id: 2, title: "Task B"),
        };
        var paged = new PagedResult<TaskItem>
        {
            Items = tasks,
            TotalCount = 2,
            Page = 1,
            PageSize = 10,
        };
        _taskRepo.Setup(r => r.GetAllAsync(It.IsAny<TaskListQuery>(), UserId, It.IsAny<CancellationToken>()))
                 .ReturnsAsync(paged);

        var result = await _taskService.GetAllAsync(new TaskListQuery(), UserId);

        result.Items.Should().HaveCount(2);
        result.TotalCount.Should().Be(2);
        result.Items.First().Title.Should().Be("Task A");
    }

    // ─── UpdateAsync ─────────────────────────────────────────────────────────

    [Fact]
    public async Task UpdateAsync_TitleChange_UpdatesTask()
    {
        var task = CreateTestTask(id: 1, title: "Old title");
        _taskRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>()))
                 .ReturnsAsync(task);
        _taskRepo.Setup(r => r.UpdateAsync(It.IsAny<TaskItem>(), It.IsAny<CancellationToken>()))
                 .Returns(Task.CompletedTask);

        var dto = new UpdateTaskDto { Title = "New title" };
        var result = await _taskService.UpdateAsync(1, dto, UserId);

        result.Title.Should().Be("New title");
        _taskRepo.Verify(r => r.AddStateChangeAsync(It.IsAny<TaskStateChange>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task UpdateAsync_StatusChange_CreatesStateChangeRecord()
    {
        var task = CreateTestTask(id: 1, status: TaskState.Pendiente);
        _taskRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>()))
                 .ReturnsAsync(task);
        _taskRepo.Setup(r => r.AddStateChangeAsync(It.IsAny<TaskStateChange>(), It.IsAny<CancellationToken>()))
                 .Returns(Task.CompletedTask);
        _taskRepo.Setup(r => r.UpdateAsync(It.IsAny<TaskItem>(), It.IsAny<CancellationToken>()))
                 .Returns(Task.CompletedTask);

        var dto = new UpdateTaskDto { Status = TaskState.EnProgreso };
        var result = await _taskService.UpdateAsync(1, dto, UserId);

        result.Status.Should().Be(nameof(TaskState.EnProgreso));
        _taskRepo.Verify(r => r.AddStateChangeAsync(
            It.Is<TaskStateChange>(sc => sc.OldStatus == TaskState.Pendiente && sc.NewStatus == TaskState.EnProgreso),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_NotFound_ThrowsNotFoundException()
    {
        _taskRepo.Setup(r => r.GetByIdAsync(999, It.IsAny<CancellationToken>()))
                 .ReturnsAsync((TaskItem?)null);

        var act = () => _taskService.UpdateAsync(999, new UpdateTaskDto(), UserId);

        await act.Should().ThrowAsync<NotFoundException>();
    }

    // ─── DeleteAsync ─────────────────────────────────────────────────────────

    [Fact]
    public async Task DeleteAsync_ExistingTask_SoftDeletesAndLogs()
    {
        var task = CreateTestTask(id: 7);
        _taskRepo.Setup(r => r.GetByIdAsync(7, It.IsAny<CancellationToken>()))
                 .ReturnsAsync(task);

        TaskItem? capturedTask = null;
        TaskDeleteLog? capturedLog = null;
        _taskRepo.Setup(r => r.UpdateAsync(It.IsAny<TaskItem>(), It.IsAny<CancellationToken>()))
                 .Callback<TaskItem, CancellationToken>((t, _) => capturedTask = t)
                 .Returns(Task.CompletedTask);
        _taskRepo.Setup(r => r.AddDeleteLogAsync(It.IsAny<TaskDeleteLog>(), It.IsAny<CancellationToken>()))
                 .Callback<TaskDeleteLog, CancellationToken>((l, _) => capturedLog = l)
                 .Returns(Task.CompletedTask);

        await _taskService.DeleteAsync(7, UserId);

        capturedTask.Should().NotBeNull();
        capturedTask!.IsDeleted.Should().BeTrue();
        capturedTask.DeletedAt.Should().NotBeNull();
        capturedLog.Should().NotBeNull();
        capturedLog!.TaskId.Should().Be(7);
        capturedLog.DeletedByUserId.Should().Be(UserId);
    }

    [Fact]
    public async Task DeleteAsync_NotFound_ThrowsNotFoundException()
    {
        _taskRepo.Setup(r => r.GetByIdAsync(999, It.IsAny<CancellationToken>()))
                 .ReturnsAsync((TaskItem?)null);

        var act = () => _taskService.DeleteAsync(999, UserId);

        await act.Should().ThrowAsync<NotFoundException>();
    }

    [Fact]
    public async Task DeleteAsync_WrongUser_ThrowsNotFoundException()
    {
        var task = CreateTestTask(id: 7, createdByUserId: 999);
        _taskRepo.Setup(r => r.GetByIdAsync(7, It.IsAny<CancellationToken>()))
                 .ReturnsAsync(task);

        var act = () => _taskService.DeleteAsync(7, UserId);

        await act.Should().ThrowAsync<NotFoundException>();
    }

    [Fact]
    public async Task UpdateAsync_WrongUser_ThrowsNotFoundException()
    {
        var task = CreateTestTask(id: 1, createdByUserId: 999);
        _taskRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>()))
                 .ReturnsAsync(task);

        var act = () => _taskService.UpdateAsync(1, new UpdateTaskDto { Title = "New" }, UserId);

        await act.Should().ThrowAsync<NotFoundException>();
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    private static TaskItem CreateTestTask(
        int id = 1,
        string title = "Test task",
        TaskState status = TaskState.Pendiente,
        int priority = 3,
        int createdByUserId = 1)
    {
        return new TaskItem
        {
            Id = id,
            Title = title,
            Description = null,
            Status = status,
            Priority = priority,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
            CreatedByUserId = createdByUserId,
            IsDeleted = false,
        };
    }
}
