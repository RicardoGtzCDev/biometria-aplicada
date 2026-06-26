import { Component, inject, input, DestroyRef, OnInit, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { toObservable } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzMessageService } from 'ng-zorro-antd/message';
import { TaskStore } from '@app/core/stores/task.store';
import { ITaskForm, TFormControlCoverter } from '@app/shared/models/form.model';
import { TaskState } from '@app/shared/models/task.model';

const STATUS_OPTIONS: { label: string; value: TaskState }[] = [
  { label: 'Pendiente', value: 'Pendiente' },
  { label: 'En progreso', value: 'EnProgreso' },
  { label: 'Completada', value: 'Completada' },
];

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-header">
      <h2>{{ isEdit ? 'Editar tarea' : 'Nueva tarea' }}</h2>
    </div>

    <div class="card" style="max-width:600px; margin:0 auto">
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
          <button type="button" class="btn-secondary" (click)="goBack()">
            Cancelar
          </button>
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
  private msg = inject(NzMessageService);
  store = inject(TaskStore);

  statusOptions = STATUS_OPTIONS;
  // withComponentInputBinding binds route params as string.
  // { transform: Number } converts to number so comparisons work correctly.
  id = input<number>();

  /** Converts route param (string) to number when accessed. */
  idNum = computed(() => this.id() ? Number(this.id()) : undefined);
  submitting = false;

  get isEdit(): boolean {
    return !!this.route.snapshot.data['isEdit'];
  }

  constructor() {
    // Patch form when the selected task is loaded from API
    toObservable(this.store.selectedTask)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((task) => {
        if (task && this.idNum()) {
          this.form.patchValue({
            title: task.title,
            description: task.description ?? '',
            priority: task.priority,
            status: task.status,
          });
        }
      });

    // React to store error — show toast and stop submitting
    toObservable(this.store.error)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((err) => {
        if (err) {
          this.submitting = false;
          this.msg.error(err);
        }
      });

    // React to task list change — indicates create succeeded
    toObservable(this.store.tasks)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.submitting && !this.store.error()) {
          this.submitting = false;
          this.msg.success(this.isEdit ? 'Tarea actualizada' : 'Tarea creada');
          this.router.navigate(['/tasks']);
        }
      });
  }

  form = this.fb.group<TFormControlCoverter<ITaskForm>>({
    title: new FormControl('', [Validators.required, Validators.maxLength(200)]),
    description: new FormControl(''),
    priority: new FormControl(3, [Validators.required, Validators.min(1), Validators.max(5)]),
    status: new FormControl<'Pendiente' | 'EnProgreso' | 'Completada'>('Pendiente'),
  });

  ngOnInit(): void {
    this.store.clearError();
    if (this.isEdit && this.idNum()) {
      this.store.loadTask(this.idNum()!);
    }
  }

  goBack(): void {
    this.router.navigate(['/tasks']);
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.submitting = true;
    this.store.clearError();

    const val = this.form.value;
    const payload = {
      title: val.title!,
      description: val.description || undefined,
      priority: val.priority!,
      ...(this.isEdit ? { status: val.status as TaskState } : {}),
    };

    if (this.isEdit && this.idNum()) {
      this.store.update({ id: this.idNum()!, dto: payload });
    } else {
      this.store.create(payload);
    }
  }
}
