import { Pipe, PipeTransform } from '@angular/core';
import { TaskState } from '@app/shared/models/task.model';

/** Maps TaskState enum values to human-readable Spanish labels. */
@Pipe({
  name: 'taskStatus',
  standalone: true,
})
export class TaskStatusPipe implements PipeTransform {
  private readonly labels: Record<TaskState, string> = {
    Pendiente: 'Pendiente',
    EnProgreso: 'En progreso',
    Completada: 'Completada',
  };

  transform(value: TaskState): string {
    return this.labels[value] ?? value;
  }
}