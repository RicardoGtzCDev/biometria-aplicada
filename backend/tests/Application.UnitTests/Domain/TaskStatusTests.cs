using Domain.Enums;
using Xunit;

namespace Application.UnitTests.Domain;

public class TaskStateTests
{
    [Fact]
    public void TaskState_HasCorrectIntegerValues()
    {
        Assert.Equal(0, (int)TaskState.Pendiente);
        Assert.Equal(1, (int)TaskState.EnProgreso);
        Assert.Equal(2, (int)TaskState.Completada);
    }

    [Fact]
    public void TaskState_HasThreeDistinctValues()
    {
        var values = Enum.GetValues<TaskState>();
        Assert.Equal(3, values.Length);
    }
}
