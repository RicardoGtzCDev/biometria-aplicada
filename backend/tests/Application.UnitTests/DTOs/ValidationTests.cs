using System.ComponentModel.DataAnnotations;
using Xunit;
using Application.Common;
using Application.DTOs.Auth;
using Application.DTOs.Tasks;
using Domain.Enums;
using FluentAssertions;

namespace Application.UnitTests.DTOs;

public class ValidationTests
{
    private static IList<ValidationResult> ValidateModel(object model)
    {
        var results = new List<ValidationResult>();
        var context = new ValidationContext(model);
        Validator.TryValidateObject(model, context, results, validateAllProperties: true);
        return results;
    }

    // ─── RegisterDto ─────────────────────────────────────────────────────────

    [Fact]
    public void RegisterDto_ValidPassword_Passes()
    {
        var dto = new RegisterDto { Email = "test@example.com", Password = "SecurePass1!" };
        var results = ValidateModel(dto);
        results.Should().BeEmpty();
    }

    [Fact]
    public void RegisterDto_EmptyPassword_Fails()
    {
        var dto = new RegisterDto { Email = "test@example.com", Password = "" };
        var results = ValidateModel(dto);
        results.Should().Contain(r => r.ErrorMessage!.Contains("required", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public void RegisterDto_WeakPassword_FailsOWASP()
    {
        var dto = new RegisterDto { Email = "test@example.com", Password = "123" };
        var results = ValidateModel(dto);
        results.Should().Contain(r => r.ErrorMessage!.Contains("OWASP", StringComparison.OrdinalIgnoreCase)
                                      || r.ErrorMessage!.Contains("Password must", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public void RegisterDto_InvalidEmail_Fails()
    {
        var dto = new RegisterDto { Email = "not-an-email", Password = "SecurePass1!" };
        var results = ValidateModel(dto);
        results.Should().Contain(r => r.MemberNames.Contains("Email"));
    }

    // ─── CreateTaskDto ──────────────────────────────────────────────────────

    [Fact]
    public void CreateTaskDto_Valid_Passes()
    {
        var dto = new CreateTaskDto { Title = "Fix bug", Description = "Details", Priority = 3 };
        var results = ValidateModel(dto);
        results.Should().BeEmpty();
    }

    [Fact]
    public void CreateTaskDto_TitleRequired_FailsWhenEmpty()
    {
        var dto = new CreateTaskDto { Title = "", Priority = 3 };
        var results = ValidateModel(dto);
        results.Should().Contain(r => r.MemberNames.Contains("Title"));
    }

    [Fact]
    public void CreateTaskDto_TitleTooLong_Fails()
    {
        var dto = new CreateTaskDto { Title = new string('x', 201), Priority = 3 };
        var results = ValidateModel(dto);
        results.Should().Contain(r => r.MemberNames.Contains("Title")
                                      && r.ErrorMessage!.Contains("200"));
    }

    [Fact]
    public void CreateTaskDto_DescriptionOptional_PassesWhenNull()
    {
        var dto = new CreateTaskDto { Title = "Valid title", Description = null, Priority = 3 };
        var results = ValidateModel(dto);
        results.Should().BeEmpty();
    }

    [Fact]
    public void CreateTaskDto_PriorityOutOfRange_Fails()
    {
        var dto = new CreateTaskDto { Title = "Valid title", Priority = 0 };
        var results = ValidateModel(dto);
        results.Should().Contain(r => r.MemberNames.Contains("Priority"));
    }

    [Fact]
    public void CreateTaskDto_DefaultPriority_IsThree()
    {
        var dto = new CreateTaskDto { Title = "Valid title" };
        dto.Priority.Should().Be(ValidationConstants.PriorityDefault);
    }

    // ─── UpdateTaskDto ──────────────────────────────────────────────────────

    [Fact]
    public void UpdateTaskDto_AllOptional_PassesWhenEmpty()
    {
        var dto = new UpdateTaskDto();
        var results = ValidateModel(dto);
        results.Should().BeEmpty();
    }

    // ─── TaskListQuery ──────────────────────────────────────────────────────

    [Fact]
    public void TaskListQuery_DefaultValues_AreCorrect()
    {
        var query = new TaskListQuery();
        query.Page.Should().Be(1);
        query.PageSize.Should().Be(ValidationConstants.DefaultPageSize);
    }

    [Fact]
    public void TaskListQuery_PageZero_Fails()
    {
        var query = new TaskListQuery { Page = 0 };
        var results = ValidateModel(query);
        results.Should().Contain(r => r.MemberNames.Contains("Page"));
    }

    [Fact]
    public void TaskListQuery_PageSizeExceedsMax_Fails()
    {
        var query = new TaskListQuery { PageSize = 100 };
        var results = ValidateModel(query);
        results.Should().Contain(r => r.MemberNames.Contains("PageSize"));
    }

    // ─── TaskState (enum) ──────────────────────────────────────────────────

    [Theory]
    [InlineData(0, "Pendiente")]
    [InlineData(1, "EnProgreso")]
    [InlineData(2, "Completada")]
    public void TaskState_EnumValues_AreCorrect(int value, string expectedName)
    {
        ((TaskState)value).ToString().Should().Be(expectedName);
    }
}
