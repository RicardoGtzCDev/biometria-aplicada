import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { TaskStore } from '../../../core/stores/task.store';
import { AuthStore } from '../../../core/stores/auth.store';
import { Task } from '../../../shared/models/task.model';

const STATUS_OPTIONS: { label: string; value: string }[] = [
  { label: 'Todos', value: '' },
  { label: 'Pendiente', value: 'Pendiente' },
  { label: 'En progreso', value: 'EnProgreso' },
  { label: 'Completada', value: 'Completada' },
];

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  template: `
    <div class="container">
      <div class="header">
        <h2>Mis tareas</h2>
        <a routerLink="/tasks/new" class="btn btn-primary">+ Nueva tarea</a>
      </div>

      <!-- Filters -->
      <form [formGroup]="filterForm" class="filters">
        <input
          type="text"
          formControlName="title"
          placeholder="Buscar por título..."
          (input)="onFilterChange()"
        />
        <select formControlName="status" (change)="onFilterChange()">
          @for (opt of statusOptions; track opt.value) {
            <option [value]="opt.value">{{ opt.label }}</option>
          }
        </select>
        <select formControlName="priority" (change)="onFilterChange()">
          <option [value]="null">Prioridad: todas</option>
          <option [value]="1">1 (Alta)</option>
          <option [value]="2">2</option>
          <option [value]="3">3</option>
          <option [value]="4">4</option>
          <option [value]="5">5 (Baja)</option>
        </select>
      </form>

      @if (store.loading()) {
        <p>Cargando...</p>
      } @else if (store.tasks().length === 0) {
        <p class="empty">No hay tareas para mostrar.</p>
      } @else {
        <table class="task-table">
          <thead>
            <tr>
              <th>Título</th>
              <th>Estado</th>
              <th>Prioridad</th>
              <th>Creada</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            @for (task of store.tasks(); track task.id) {
              <tr>
                <td>
                  <a [routerLink]="['/tasks', task.id]">{{ task.title }}</a>
                </td>
                <td><span class="badge badge-{{ task.status }}">{{ task.status }}</span></td>
                <td>{{ task.priority }}</td>
                <td>{{ task.createdAt | date: 'dd/MM/yyyy' }}</td>
                <td>
                  <a [routerLink]="['/tasks', task.id, 'edit']" class="btn btn-sm">Editar</a>
                  <button class="btn btn-sm btn-danger" (click)="deleteTask(task)">Eliminar</button>
                </td>
              </tr>
            }
          </tbody>
        </table>

        <!-- Pagination -->
        <div class="pagination">
          <button (click)="prevPage()" [disabled]="store.currentPage() <= 1">Anterior</button>
          <span>Página {{ store.currentPage() }} de {{ store.totalPages() || 1 }}</span>
          <button (click)="nextPage()" [disabled]="store.currentPage() >= store.totalPages()">Siguiente</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .container { max-width: 900px; margin: 2rem auto; padding: 0 1rem; }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
    .filters { display: flex; gap: 0.75rem; margin-bottom: 1rem; flex-wrap: wrap; }
    .filters input, .filters select { padding: 0.4rem; border: 1px solid #ccc; border-radius: 4px; }
    .task-table { width: 100%; border-collapse: collapse; margin-bottom: 1rem; }
    .task-table th, .task-table td { padding: 0.6rem; border-bottom: 1px solid #eee; text-align: left; }
    .task-table th { font-weight: 600; background: #f9f9f9; }
    .badge { padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.8rem; font-weight: 600; }
    .badge-Pendiente { background: #fff3cd; color: #856404; }
    .badge-EnProgreso { background: #cfe2ff; color: #084298; }
    .badge-Completada { background: #d1e7dd; color: #0f5132; }
    .btn { padding: 0.4rem 0.75rem; border-radius: 4px; text-decoration: none; border: none; cursor: pointer; font-size: 0.85rem; }
    .btn-primary { background: #0d6efd; color: white; }
    .btn-sm { background: #6c757d; color: white; }
    .btn-danger { background: #dc3545; color: white; }
    .pagination { display: flex; justify-content: center; gap: 1rem; align-items: center; }
    .pagination button { padding: 0.4rem 0.8rem; }
    .pagination button:disabled { opacity: 0.5; cursor: not-allowed; }
    .empty { color: #666; font-style: italic; }
  `],
})
export class TaskListComponent implements OnInit {
  store = inject(TaskStore);
  private authStore = inject(AuthStore);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  statusOptions = STATUS_OPTIONS;

  filterForm = this.fb.group({
    title: [''],
    status: [''],
    priority: [null as number | null],
  });

  ngOnInit(): void {
    if (!this.authStore.isAuthenticated()) {
      this.router.navigate(['/auth/login']);
      return;
    }
    this.store.loadTasks(this.store.query());
  }

  onFilterChange(): void {
    const val = this.filterForm.value;
    this.store.setQuery({
      page: 1,
      title: val.title || undefined,
      status: val.status || undefined,
      priority: val.priority ?? undefined,
    });
    this.store.loadTasks(this.store.query());
  }

  prevPage(): void {
    const current = this.store.currentPage();
    if (current > 1) {
      this.store.setQuery({ page: current - 1 });
    }
  }

  nextPage(): void {
    const current = this.store.currentPage();
    const total = this.store.totalPages();
    if (current < total) {
      this.store.setQuery({ page: current + 1 });
    }
  }

  deleteTask(task: Task): void {
    if (!confirm(`¿Eliminar "${task.title}"?`)) return;
    this.store.delete(task.id);
  }
}
