using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using BC = BCrypt.Net.BCrypt;

namespace Infrastructure.Data;

/// <summary>
/// Seeds a test user in development environments.
/// Called automatically on startup when ASPNETCORE_ENVIRONMENT=Development.
/// </summary>
public static class DatabaseSeeder
{
    public static async Task SeedAsync(TaskManagerDbContext db)
    {
        if (await db.Users.AnyAsync()) return;

        var testUser = new User
        {
            Email = "demo@biometria.com",
            PasswordHash = BC.HashPassword("Demo1234!"),
            CreatedAt = DateTime.UtcNow,
        };

        db.Users.Add(testUser);
        await db.SaveChangesAsync();
    }
}