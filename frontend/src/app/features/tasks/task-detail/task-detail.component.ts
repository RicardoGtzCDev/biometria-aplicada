import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { TaskService } from '../../../core/services/task.service';
import { Task } from '../../../shared/models/task.model';

@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="container">
      @if (loading) {
        <p>Cargando...</p>
      } @else if (!task) {
        <p>Tarea no encontrada.</p>
        <a routerLink="/tasks">Volver al listado</a>
      } @else {
        <div class="card">
          <div class="card-header">
            <h2>{{ task.title }}</h2>
            <span class="badge badge-{{ task.status }}">{{ task.status }}</span>
          </div>

          <div class="detail-row">
            <strong>Descripción:</strong>
            <p>{{ task.description || 'Sin descripción' }}</p>
          </div>

          <div class="detail-row">
            <strong>Prioridad:</strong>
            <span>{{ task.priority }} (1 = alta, 5 = baja)</span>
          </div>

          <div class="detail-row">
            <strong>Creada:</strong>
            <span>{{ task.createdAt | date: 'dd/MM/yyyy HH:mm' }}</span>
          </div>

          <div class="detail-row">
            <strong>Última actualización:</strong>
            <span>{{ task.updatedAt | date: 'dd/MM/yyyy HH:mm' }}</span>
          </div>

          <div class="actions">
            <a [routerLink]="['/tasks', task.id, 'edit']" class="btn btn-primary">Editar</a>
            <button class="btn btn-danger" (click)="deleteTask()">Eliminar</button>
            <a routerLink="/tasks" class="btn btn-secondary">Volver</a>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .container { max-width: 700px; margin: 2rem auto; padding: 0 1rem; }
    .card {
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 1.5rem;
      background: #fff;
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 1.5rem;
      gap: 1rem;
    }
    .card-header h2 { margin: 0; }
    .detail-row {
      display: flex;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
      padding-bottom: 0.75rem;
      border-bottom: 1px solid #f0f0f0;
    }
    .detail-row strong { min-width: 180px; }
    .detail-row p { margin: 0; flex: 1; }
    .badge { padding: 0.25rem 0.6rem; border-radius: 4px; font-size: 0.85rem; font-weight: 600; }
    .badge-Pendiente { background: #fff3cd; color: #856404; }
    .badge-EnProgreso { background: #cfe2ff; color: #084298; }
    .badge-Completada { background: #d1e7dd; color: #0f5132; }
    .actions { display: flex; gap: 0.75rem; margin-top: 1.5rem; }
    .btn {
      padding: 0.5rem 1rem; border-radius: 4px; text-decoration: none;
      border: none; cursor: pointer; font-size: 0.9rem;
    }
    .btn-primary { background: #0d6efd; color: white; }
    .btn-danger { background: #dc3545; color: white; }
    .btn-secondary { background: #6c757d; color: white; }
  `],
})
export class TaskDetailComponent implements OnInit {
  private taskService = inject(TaskService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  task: Task | null = null;
  loading = false;

  ngOnInit(): void {
    const id = +this.route.snapshot.paramMap.get('id')!;
    this.loading = true;
    this.taskService.getById(id).subscribe({
      next: (t) => { this.task = t; this.loading = false; },
      error: () => { this.task = null; this.loading = false; },
    });
  }

  deleteTask(): void {
    if (!this.task || !confirm(`¿Eliminar "${this.task.title}"?`)) return;
    this.taskService.delete(this.task.id).subscribe(() =>
      this.router.navigate(['/tasks'])
    );
  }
}
