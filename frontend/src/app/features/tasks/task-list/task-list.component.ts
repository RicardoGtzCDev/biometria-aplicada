import { Component, OnInit, inject, DestroyRef, effect } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { toObservable } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzMessageService } from 'ng-zorro-antd/message';
import { TaskStore } from '@app/core/stores/task.store';
import { AuthStore } from '@app/core/stores/auth.store';
import { Task } from '@app/shared/models/task.model';
import { IFilterForm, TFormControlCoverter } from '@app/shared/models/form.model';
import { TaskStatusPipe } from '@app/shared/pipes/task-status.pipe';


const STATUS_OPTIONS: { label: string; value: string }[] = [
  { label: 'Todos', value: '' },
  { label: 'Pendiente', value: 'Pendiente' },
  { label: 'En progreso', value: 'EnProgreso' },
  { label: 'Completada', value: 'Completada' },
];

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, DatePipe, TaskStatusPipe],
  template: `
    <div class="page-header">
      <h2>Mis tareas</h2>
      <button class="btn-primary btn-sm" (click)="navigateToNew()">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Nueva tarea
      </button>
    </div>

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
        <option [value]="''">Prioridad: todas</option>
        <option [value]="1">1 (Alta)</option>
        <option [value]="2">2</option>
        <option [value]="3">3</option>
        <option [value]="4">4</option>
        <option [value]="5">5 (Baja)</option>
      </select>
    </form>

    @if (store.loading()) {
      <div class="card" style="text-align:center; padding:2rem; color:var(--color-text-muted)">
        Cargando tareas...
      </div>
    } @else if (store.tasks().length === 0) {
      <div class="card empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M9 11l3 3L22 4"/>
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
        </svg>
        <p>No hay tareas para mostrar.</p>
        <button class="link" (click)="navigateToNew()">Creá tu primera tarea</button>
      </div>
    } @else {
      <div class="card" style="padding:0; overflow:hidden">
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
            @for (task of store.tasks(); track task) {
              <tr>
                <td class="task-title-cell">
                  <a [routerLink]="['/tasks', task.id]" class="task-title">{{ task.title }}</a>
                </td>
                <td>
                  <span class="badge badge-{{ task.status }}">{{ task.status | taskStatus }}</span>
                </td>
                <td>
                  <span class="priority-value" [class]="priorityClass(task.priority)">
                    {{ task.priority }}
                  </span>
                </td>
                <td>{{ task.createdAt | date: 'dd/MM/yyyy' }}</td>
                <td>
                  <button class="btn-secondary btn-sm" (click)="navigateToEdit(task.id)">Editar</button>
                  <button class="btn-danger btn-sm" (click)="deleteTask(task)" style="margin-left:0.375rem">Eliminar</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <div class="pagination">
        <button
          class="btn-secondary btn-sm"
          (click)="prevPage()"
          [disabled]="store.currentPage() <= 1"
        >
          Anterior
        </button>
        <span class="pagination-info">
          Página {{ store.currentPage() }} de {{ store.totalPages() || 1 }}
        </span>
        <button
          class="btn-secondary btn-sm"
          (click)="nextPage()"
          [disabled]="store.currentPage() >= store.totalPages()"
        >
          Siguiente
        </button>
      </div>
    }
  `,
})
export class TaskListComponent implements OnInit {
  store = inject(TaskStore);
  private authStore = inject(AuthStore);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private modal = inject(NzModalService);
  private msg = inject(NzMessageService);
  private destroyRef = inject(DestroyRef);

  // Prevents re-loading on trivial back-navigation.
  // Reloads only when a mutation (create/update/delete) happened
  // elsewhere, tracked via store.listDirty().

  statusOptions = STATUS_OPTIONS;

  filterForm = this.fb.group<TFormControlCoverter<IFilterForm>>({
    title: new FormControl(''),
    status: new FormControl(''),
    priority: new FormControl(''),
  });

  constructor() {
    toObservable(this.store.error)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((err) => {
        if (err) this.msg.error(err);
      });

    effect(() => {
      console.log('effect',this.store.tasks());
    });
  }

  ngOnInit(): void {
    if (!this.authStore.isAuthenticated()) {
      this.router.navigate(['/auth/login']);
      return;
    }
    this.store.clearError();

    // Sync form with store query so the UI reflects the filter state
    // that produced the current results (handles back-navigation reuse)
    const q = this.store.query();
    this.filterForm.patchValue({
      title: q.title ?? '',
      status: q.status ?? '',
      priority: q.priority != null ? String(q.priority) : '',
    });

    // Always reload on first load (tasks = []) or after a mutation (listDirty = true).
    // Skip only when returning from detail/form without changes — store has valid data.
    if (!this.store.listDirty() && this.store.tasks().length > 0) {
      return;
    }
    this.store.markListClean();
    this.store.loadTasks(q);
  }

  navigateToNew(): void {
    this.router.navigate(['/tasks/new']);
  }

  navigateToEdit(id: number): void {
    this.router.navigate(['/tasks', id, 'edit']);
  }

  priorityClass(priority: number): string {
    if (priority <= 2) return 'priority-high';
    if (priority <= 3) return 'priority-medium';
    return 'priority-low';
  }

  onFilterChange(): void {
    this.store.clearError();
    const val = this.filterForm.value;
    const query: Parameters<typeof this.store.setQuery>[0] = {
      page: 1,
      title: val.title || undefined,
      status: val.status || undefined,
      priority: val.priority ? parseInt(val.priority, 10) : undefined,
    };
    this.store.setQuery(query);
    this.store.loadTasks(this.store.query());
  }

  prevPage(): void {
    const current = this.store.currentPage();
    if (current > 1) {
      this.store.setQuery({ page: current - 1 });
      this.store.loadTasks(this.store.query());
    }
  }

  nextPage(): void {
    const current = this.store.currentPage();
    const total = this.store.totalPages();
    if (current < total) {
      this.store.setQuery({ page: current + 1 });
      this.store.loadTasks(this.store.query());
    }
  }

  deleteTask(task: Task): void {
    this.modal.confirm({
      nzTitle: '¿Eliminar tarea?',
      nzContent: `"${task.title}" será eliminada permanentemente.`,
      nzOkText: 'Eliminar',
      nzOkDanger: true,
      nzOnOk: () => this.store.delete(task.id),
    });
  }
}
