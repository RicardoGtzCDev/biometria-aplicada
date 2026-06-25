using Application.Common;
using Application.DTOs.Tasks;
using Application.Interfaces;
using Domain.Entities;
using Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class TaskRepository : ITaskRepository
{
    private readonly TaskManagerDbContext _ctx;

    public TaskRepository(TaskManagerDbContext ctx) => _ctx = ctx;

    public async Task<TaskItem?> GetByIdAsync(int id, CancellationToken ct = default)
        // Query filter in EF config excludes soft-deleted automatically
        => await _ctx.Tasks.FindAsync(new object[] { id }, ct);

    public async Task<PagedResult<TaskItem>> GetAllAsync(
        TaskListQuery query,
        int userId,
        CancellationToken ct = default)
    {
        var baseQuery = _ctx.Tasks.Where(t => t.CreatedByUserId == userId);

        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            if (Enum.TryParse<Domain.Enums.TaskState>(query.Status, ignoreCase: true, out var status))
            {
                baseQuery = baseQuery.Where(t => t.Status == status);
            }
        }

        if (query.Priority.HasValue)
        {
            baseQuery = baseQuery.Where(t => t.Priority == query.Priority.Value);
        }

        if (!string.IsNullOrWhiteSpace(query.Title))
        {
            var term = query.Title.Trim().ToLower();
            baseQuery = baseQuery.Where(t =>
                t.Title.ToLower().Contains(term) ||
                (t.Description != null && t.Description.ToLower().Contains(term)));
        }

        var totalCount = await baseQuery.CountAsync(ct);

        var items = await baseQuery
            .OrderByDescending(t => t.CreatedAt)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync(ct);

        return new PagedResult<TaskItem>
        {
            Items = items,
            TotalCount = totalCount,
            Page = query.Page,
            PageSize = query.PageSize,
        };
    }

    public async Task<TaskItem> CreateAsync(TaskItem task, CancellationToken ct = default)
    {
        _ctx.Tasks.Add(task);
        await _ctx.SaveChangesAsync(ct);
        return task;
    }

    public async Task UpdateAsync(TaskItem task, CancellationToken ct = default)
    {
        _ctx.Tasks.Update(task);
        await _ctx.SaveChangesAsync(ct);
    }

    public async Task AddStateChangeAsync(
        TaskStateChange stateChange,
        CancellationToken ct = default)
    {
        _ctx.TaskStateChanges.Add(stateChange);
        await _ctx.SaveChangesAsync(ct);
    }

    public async Task AddDeleteLogAsync(
        TaskDeleteLog deleteLog,
        CancellationToken ct = default)
    {
        _ctx.TaskDeleteLogs.Add(deleteLog);
        await _ctx.SaveChangesAsync(ct);
    }
}
