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

        // Relationships
        builder.HasOne(l => l.Task)
               .WithOne()
               .HasForeignKey<TaskDeleteLog>(l => l.TaskId)
               .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(l => l.DeletedByUser)
               .WithMany()
               .HasForeignKey(l => l.DeletedByUserId)
               .OnDelete(DeleteBehavior.Restrict);
    }
}
