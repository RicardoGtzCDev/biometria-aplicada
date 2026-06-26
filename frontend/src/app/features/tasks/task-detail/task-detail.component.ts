import { Component, OnInit, inject, input, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { toObservable } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzMessageService } from 'ng-zorro-antd/message';
import { TaskStore } from '@app/core/stores/task.store';
import { TaskStatusPipe } from '@app/shared/pipes/task-status.pipe';

@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [DatePipe, TaskStatusPipe],
  template: `
    @if (store.loading()) {
      <div class="card" style="text-align:center; padding:2rem; color:var(--color-text-muted)">
        Cargando tarea...
      </div>
    } @else if (!store.selectedTask()) {
      <div class="card empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <p>Tarea no encontrada.</p>
        <button class="btn-secondary" (click)="goBack()">Volver al listado</button>
      </div>
    } @else {
      <div class="card">
        <div class="card-header">
          <h2>{{ store.selectedTask()!.title }}</h2>
          <span class="badge badge-{{ store.selectedTask()!.status }}">
            {{ store.selectedTask()!.status | taskStatus }}
          </span>
        </div>

        <div class="detail-row">
          <strong>Descripción</strong>
          <p>{{ store.selectedTask()!.description || 'Sin descripción' }}</p>
        </div>

        <div class="detail-row">
          <strong>Prioridad</strong>
          <span class="priority-value" [class]="priorityClass(store.selectedTask()!.priority)">
            {{ store.selectedTask()!.priority }} — {{ priorityLabel(store.selectedTask()!.priority) }}
          </span>
        </div>

        <div class="detail-row">
          <strong>Creada</strong>
          <span>{{ store.selectedTask()!.createdAt | date: 'dd/MM/yyyy HH:mm' }}</span>
        </div>

        @if (store.selectedTask()!.updatedAt) {
          <div class="detail-row">
            <strong>Actualizada</strong>
            <span>{{ store.selectedTask()!.updatedAt | date: 'dd/MM/yyyy HH:mm' }}</span>
          </div>
        }

        <div class="actions">
          <button class="btn-primary btn-sm" (click)="goToEdit()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Editar
          </button>
          <button class="btn-danger btn-sm" (click)="deleteTask()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
            </svg>
            Eliminar
          </button>
          <button class="btn-secondary btn-sm" (click)="goBack()">Volver</button>
        </div>
      </div>
    }
  `,
})
export class TaskDetailComponent implements OnInit {
  store = inject(TaskStore);
  private router = inject(Router);
  private modal = inject(NzModalService);
  private msg = inject(NzMessageService);
  private destroyRef = inject(DestroyRef);

  constructor() {
    toObservable(this.store.error)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((err) => {
        if (err) {
          this.msg.error(err);
          this.router.navigate(['/tasks']);
        }
      });
  }

  // withComponentInputBinding binds route params as string.
  // { transform: Number } converts to number so comparisons work correctly.
  id = input<number>();

  /** Converts route param (string) to number when accessed. */
  idNum = computed(() => this.id() ? Number(this.id()) : undefined);

  ngOnInit(): void {
    this.store.clearError();
    if (this.idNum()) {
      this.store.loadTask(this.idNum()!);
    } else {
      this.router.navigate(['/tasks']);
    }
  }

  goToEdit(): void {
    const task = this.store.selectedTask();
    if (task) this.router.navigate(['/tasks', task.id, 'edit']);
  }

  goBack(): void {
    this.router.navigate(['/tasks']);
  }

  priorityClass(priority: number): string {
    if (priority <= 2) return 'priority-high';
    if (priority <= 3) return 'priority-medium';
    return 'priority-low';
  }

  priorityLabel(priority: number): string {
    if (priority <= 2) return 'Alta';
    if (priority <= 3) return 'Media';
    return 'Baja';
  }

  deleteTask(): void {
    const task = this.store.selectedTask();
    if (!task) return;
    this.modal.confirm({
      nzTitle: '¿Eliminar tarea?',
      nzContent: `"${task.title}" será eliminada permanentemente.`,
      nzOkText: 'Eliminar',
      nzOkDanger: true,
      nzOnOk: () => {
        this.store.delete(task.id);
        this.router.navigate(['/tasks']);
      },
    });
  }
}
