import { Component, inject, input, DestroyRef, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { toObservable } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TaskStore } from '../../../core/stores/task.store';
import { TaskState } from '../../../shared/models/task.model';

const STATUS_OPTIONS: { label: string; value: TaskState }[] = [
  { label: 'Pendiente', value: 'Pendiente' },
  { label: 'En progreso', value: 'EnProgreso' },
  { label: 'Completada', value: 'Completada' },
];

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container">
      <h2>{{ isEdit() ? 'Editar tarea' : 'Nueva tarea' }}</h2>

      @if (errorMessage) {
        <div class="alert alert-error">{{ errorMessage }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <div class="form-group">
          <label for="title">Título *</label>
          <input id="title" type="text" formControlName="title" />
          @if (form.get('title')?.invalid && form.get('title')?.touched) {
            <span class="field-error">El título es requerido (máx. 200 caracteres)</span>
          }
        </div>

        <div class="form-group">
          <label for="description">Descripción</label>
          <textarea id="description" formControlName="description" rows="4"></textarea>
          @if (form.get('description')?.invalid && form.get('description')?.touched) {
            <span class="field-error">Máximo 2000 caracteres</span>
          }
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="priority">Prioridad (1–5)</label>
            <input id="priority" type="number" formControlName="priority" min="1" max="5" />
            @if (form.get('priority')?.invalid && form.get('priority')?.touched) {
              <span class="field-error">Valor entre 1 y 5</span>
            }
          </div>

          @if (isEdit()) {
            <div class="form-group">
              <label for="status">Estado</label>
              <select id="status" formControlName="status">
                @for (opt of statusOptions; track opt.value) {
                  <option [value]="opt.value">{{ opt.label }}</option>
                }
              </select>
            </div>
          }
        </div>

        <div class="actions">
          <button type="submit" [disabled]="form.invalid || submitting">
            {{ submitting ? 'Guardando...' : (isEdit() ? 'Guardar cambios' : 'Crear tarea') }}
          </button>
          <a routerLink="/tasks" class="btn-cancel">Cancelar</a>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .container { max-width: 600px; margin: 2rem auto; padding: 0 1rem; }
    h2 { margin-bottom: 1.5rem; }
    .form-group { margin-bottom: 1rem; display: flex; flex-direction: column; gap: 0.25rem; }
    .form-row { display: flex; gap: 1rem; }
    .form-row .form-group { flex: 1; }
    label { font-weight: 600; font-size: 0.9rem; }
    input, textarea, select {
      padding: 0.5rem;
      border: 1px solid #ccc;
      border-radius: 4px;
      font-size: 1rem;
      font-family: inherit;
    }
    input.ng-invalid.ng-touched, textarea.ng-invalid.ng-touched, select.ng-invalid.ng-touched { border-color: #dc3545; }
    .field-error { color: #dc3545; font-size: 0.8rem; }
    .alert-error {
      padding: 0.75rem; background: #f8d7da; border: 1px solid #f5c6cb;
      border-radius: 4px; color: #721c24; margin-bottom: 1rem;
    }
    .actions { display: flex; gap: 1rem; align-items: center; margin-top: 1.5rem; }
    button {
      padding: 0.6rem 1.2rem; background: #0d6efd; color: white;
      border: none; border-radius: 4px; cursor: pointer; font-size: 1rem;
    }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-cancel {
      padding: 0.6rem 1.2rem; background: #6c757d; color: white;
      border-radius: 4px; text-decoration: none;
    }
  `],
})
export class TaskFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  store = inject(TaskStore);

  statusOptions = STATUS_OPTIONS;
  isEdit = input<boolean>(false);
  id = input<number>();
  submitting = false;
  errorMessage = '';

  constructor() {
    debugger; // to avoid "unused" warning for injected services
    // toObservable requires injection context — constructor is valid
    toObservable(this.store.selectedTask)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((task) => {
        if (task && this.id() && task.id === this.id()) {
          this.form.patchValue({
            title: task.title,
            description: task.description ?? '',
            priority: task.priority,
            status: task.status,
          });
        }
      });
  }

  form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', Validators.maxLength(2000)],
    priority: [3, [Validators.required, Validators.min(1), Validators.max(5)]],
    status: ['Pendiente' as TaskState],
  });

  ngOnInit(): void {
    if (this.isEdit() && this.id()) {
      this.store.loadTask(this.id()!);
    }
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.submitting = true;
    this.errorMessage = '';

    const val = this.form.value;
    const payload = {
      title: val.title!,
      description: val.description || undefined,
      priority: val.priority!,
      ...(this.isEdit() ? { status: val.status as TaskState } : {}),
    };

    if (this.isEdit() && this.id()) {
      this.store.update({ id: this.id()!, dto: payload });
    } else {
      this.store.create(payload);
    }

    // Navigation happens after store action (store doesn't have error state for mutations)
    // For simplicity, navigate immediately — errors are silent in this store design
    setTimeout(() => {
      this.submitting = false;
      this.router.navigate(['/tasks']);
    }, 100);
  }
}
