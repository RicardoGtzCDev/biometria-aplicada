using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Data.Configurations;

public class TaskDeleteLogConfiguration : IEntityTypeConfiguration<TaskDeleteLog>
{
    public void Configure(EntityTypeBuilder<TaskDeleteLog> builder)
    {
        builder.ToTable("TaskDeleteLogs");

        builder.HasKey(l => l.Id);

        builder.Property(l => l.DeletedAt)
               .IsRequired();

        // Soft-delete query filter — mirrors TaskItem filter so cascade loads don't break
        builder.HasQueryFilter(l => l.Task == null || !l.Task.IsDeleted);

        // Relationships
        builder.HasOne(l => l.Task)
               .WithOne(t => t.DeleteLog)
               .HasForeignKey<TaskDeleteLog>(l => l.TaskId)
               .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(l => l.DeletedByUser)
               .WithMany()
               .HasForeignKey(l => l.DeletedByUserId)
               .OnDelete(DeleteBehavior.Restrict);
    }
}
