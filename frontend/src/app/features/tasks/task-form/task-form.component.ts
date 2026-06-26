import { Component, inject, input, DestroyRef, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { toObservable } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
    <div class="page-header">
      <h2>{{ isEdit ? 'Editar tarea' : 'Nueva tarea' }}</h2>
    </div>

    <div class="card" style="max-width:600px; margin:0 auto">
      @if (errorMessage) {
        <div class="alert-error">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          {{ errorMessage }}
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <div class="form-group">
          <label for="title">Título *</label>
          <input id="title" type="text" formControlName="title" placeholder="Ej: Revisar documentación" />
          @if (form.get('title')?.invalid && form.get('title')?.touched) {
            <span class="field-error">
              {{ form.get('title')?.errors?.['maxlength']
                 ? 'Máximo 200 caracteres'
                 : 'El título es requerido' }}
            </span>
          }
        </div>

        <div class="form-group" style="margin-top:1rem">
          <label for="description">Descripción</label>
          <textarea
            id="description"
            formControlName="description"
            rows="4"
            placeholder="Agregá detalles sobre esta tarea..."
          ></textarea>
          @if (form.get('description')?.invalid && form.get('description')?.touched) {
            <span class="field-error">Máximo 2000 caracteres</span>
          }
        </div>

        <div class="form-row" style="margin-top:1rem; align-items:flex-start">
          <div class="form-group" style="flex:1">
            <label for="priority">Prioridad (1–5)</label>
            <input
              id="priority"
              type="number"
              formControlName="priority"
              min="1"
              max="5"
            />
            @if (form.get('priority')?.invalid && form.get('priority')?.touched) {
              <span class="field-error">Valor entre 1 y 5</span>
            }
          </div>

          @if (isEdit) {
            <div class="form-group" style="flex:1.5">
              <label for="status">Estado</label>
              <select id="status" formControlName="status" class="form-select">
                @for (opt of statusOptions; track opt.value) {
                  <option [value]="opt.value">{{ opt.label }}</option>
                }
              </select>
            </div>
          }
        </div>

        <div class="actions" style="border-top:none; padding-top:0; margin-top:1.5rem">
          <button type="submit" class="btn-primary" [disabled]="form.invalid || submitting">
            @if (submitting) {
              <span class="btn-loading"></span>
              Guardando...
            } @else {
              {{ isEdit ? 'Guardar cambios' : 'Crear tarea' }}
            }
          </button>
          <a routerLink="/tasks" class="btn-secondary" style="text-align:center">
            Cancelar
          </a>
        </div>
      </form>
    </div>
  `,
})
export class TaskFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);
  store = inject(TaskStore);

  statusOptions = STATUS_OPTIONS;
  id = input<number>();
  submitting = false;
  errorMessage = '';

  get isEdit(): boolean {
    return !!this.route.snapshot.data['isEdit'];
  }

  constructor() {
    toObservable(this.store.selectedTask)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((task) => {
        if (task && this.id()) {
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
    if (this.isEdit && this.id()) {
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
      ...(this.isEdit ? { status: val.status as TaskState } : {}),
    };

    if (this.isEdit && this.id()) {
      this.store.update({ id: this.id()!, dto: payload });
    } else {
      this.store.create(payload);
    }

    setTimeout(() => {
      this.submitting = false;
      this.router.navigate(['/tasks']);
    }, 100);
  }
}
