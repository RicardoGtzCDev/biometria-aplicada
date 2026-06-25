using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Data.Configurations;

public class TaskStateChangeConfiguration : IEntityTypeConfiguration<TaskStateChange>
{
    public void Configure(EntityTypeBuilder<TaskStateChange> builder)
    {
        builder.ToTable("TaskStateChanges");

        builder.HasKey(sc => sc.Id);

        builder.Property(sc => sc.OldStatus)
               .IsRequired()
               .HasConversion<string>();

        builder.Property(sc => sc.NewStatus)
               .IsRequired()
               .HasConversion<string>();

        builder.Property(sc => sc.ChangedAt)
               .IsRequired();

        // Relationships
        builder.HasOne(sc => sc.Task)
               .WithMany(t => t.StateChanges)
               .HasForeignKey(sc => sc.TaskId)
               .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(sc => sc.ChangedByUser)
               .WithMany()
               .HasForeignKey(sc => sc.ChangedByUserId)
               .OnDelete(DeleteBehavior.Restrict);
    }
}
