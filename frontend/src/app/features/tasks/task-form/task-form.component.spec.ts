import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { signal } from '@angular/core';
import { TaskFormComponent } from './task-form.component';
import { TaskStore } from '../../../core/stores/task.store';
import { Task } from '../../../shared/models/task.model';

const MOCK_TASK: Task = {
  id: 1,
  title: 'Existing Task',
  description: 'Existing description',
  status: 'EnProgreso',
  priority: 2,
  createdAt: '2026-01-01T00:00:00',
  updatedAt: '2026-01-01T00:00:00',
  createdByUserId: 1,
};

describe('TaskFormComponent', () => {
  let component: TaskFormComponent;
  let createSpy: jasmine.Spy;
  let updateSpy: jasmine.Spy;
  let clearErrorSpy: jasmine.Spy;

  const tasksSignal = signal<Task[]>([]);
  const errorSignal = signal<string | null>(null);
  const selectedTaskSignal = signal<Task | null>(null);

  const mockTaskStore = {
    selectedTask: selectedTaskSignal.asReadonly(),
    tasks: tasksSignal.asReadonly(),
    error: errorSignal.asReadonly(),
    create: jasmine.createSpy('create'),
    update: jasmine.createSpy('update'),
    clearError: jasmine.createSpy('clearError'),
  };

  const mockMsg = {
    success: jasmine.createSpy('success'),
    error: jasmine.createSpy('error'),
  };

  beforeEach(async () => {
    createSpy = mockTaskStore.create;
    updateSpy = mockTaskStore.update;
    clearErrorSpy = mockTaskStore.clearError;
    createSpy.calls.reset();
    updateSpy.calls.reset();
    clearErrorSpy.calls.reset();
    tasksSignal.set([]);
    errorSignal.set(null);
    selectedTaskSignal.set(null);

    await TestBed.configureTestingModule({
      imports: [TaskFormComponent],
      providers: [
        { provide: TaskStore, useValue: mockTaskStore },
        {
          provide: 'Router',
          useFactory: () => ({ navigate: jasmine.createSpy('navigate') }),
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { isEdit: false } } },
        },
        { provide: 'NzMessageService', useValue: mockMsg },
      ],
    }).compileComponents();

    component = TestBed.createComponent(TaskFormComponent).componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start in create mode (isEdit input defaults to false)', () => {
    expect(component.isEdit).toBeFalse();
  });

  it('should have invalid form when title is empty', () => {
    component.form.markAllAsTouched();
    expect(component.form.invalid).toBeTruthy();
    expect(component.form.get('title')?.invalid).toBeTruthy();
  });

  it('should have invalid form when title exceeds 200 characters', () => {
    component.form.setValue({
      title: 'a'.repeat(201),
      description: '',
      priority: 3,
      status: 'Pendiente',
    });
    component.form.markAllAsTouched();
    expect(component.form.get('title')?.errors?.['maxlength']).toBeTruthy();
  });

  it('should have valid form with required fields filled', () => {
    component.form.setValue({
      title: 'Valid title',
      description: '',
      priority: 3,
      status: 'Pendiente',
    });
    expect(component.form.valid).toBeTruthy();
  });

  it('should have invalid form when priority is out of range', () => {
    component.form.setValue({
      title: 'Valid title',
      description: '',
      priority: 0,
      status: 'Pendiente',
    });
    component.form.markAllAsTouched();
    expect(component.form.get('priority')?.invalid).toBeTruthy();
  });

  it('should have 3 status options', () => {
    expect(component.statusOptions).toHaveSize(3);
    expect(component.statusOptions.map((o) => o.value)).toContain('Pendiente');
    expect(component.statusOptions.map((o) => o.value)).toContain('EnProgreso');
    expect(component.statusOptions.map((o) => o.value)).toContain('Completada');
  });

  it('should call store.create with form values on submit in create mode', () => {
    component.form.setValue({
      title: 'New Task',
      description: 'Description',
      priority: 3,
      status: 'Pendiente',
    });
    component.onSubmit();

    expect(createSpy).toHaveBeenCalledWith({
      title: 'New Task',
      description: 'Description',
      priority: 3,
    });
  });
});
