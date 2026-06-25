import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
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
  let router: jasmine.SpyObj<Router>;

  const mockTaskStore = {
    selectedTask: signal<Task | null>(null),
    create: jasmine.createSpy('create'),
    update: jasmine.createSpy('update'),
  };

  function createComponent(isEdit = false): TaskFormComponent {
    router = jasmine.createSpyObj('Router', ['navigate']);

    const fixture = TestBed.configureTestingModule({
      imports: [TaskFormComponent],
      providers: [
        provideRouter([]),
        { provide: TaskStore, useValue: mockTaskStore },
        { provide: Router, useValue: router },
      ],
    }).createComponent(TaskFormComponent);

    if (isEdit) {
      mockTaskStore.selectedTask.set(MOCK_TASK);
    }

    return fixture.componentInstance;
  }

  beforeEach(async () => {
    mockTaskStore.create.calls.reset();
    mockTaskStore.update.calls.reset();
    mockTaskStore.selectedTask.set(null);
  });

  it('should create', () => {
    const comp = createComponent(false);
    expect(comp).toBeTruthy();
  });

  it('should start in create mode (isEdit input defaults to false)', () => {
    const comp = createComponent(false);
    expect(comp.isEdit()).toBeFalse();
  });

  it('should have invalid form when title is empty', () => {
    const comp = createComponent(false);
    comp.form.markAllAsTouched();
    expect(comp.form.invalid).toBeTrue();
    expect(comp.form.get('title')?.invalid).toBeTrue();
  });

  it('should have invalid form when title exceeds 200 characters', () => {
    const comp = createComponent(false);
    comp.form.setValue({
      title: 'a'.repeat(201),
      description: '',
      priority: 3,
      status: 'Pendiente',
    });
    comp.form.markAllAsTouched();
    expect(comp.form.get('title')?.errors?.['maxlength']).toBeTruthy();
  });

  it('should have valid form with required fields filled', () => {
    const comp = createComponent(false);
    comp.form.setValue({
      title: 'Valid title',
      description: '',
      priority: 3,
      status: 'Pendiente',
    });
    expect(comp.form.valid).toBeTrue();
  });

  it('should have invalid form when priority is out of range', () => {
    const comp = createComponent(false);
    comp.form.setValue({
      title: 'Valid title',
      description: '',
      priority: 0,
      status: 'Pendiente',
    });
    comp.form.markAllAsTouched();
    expect(comp.form.get('priority')?.invalid).toBeTrue();
  });

  it('should have 3 status options', () => {
    const comp = createComponent(false);
    expect(comp.statusOptions).toHaveSize(3);
    expect(comp.statusOptions.map((o) => o.value)).toContain('Pendiente');
    expect(comp.statusOptions.map((o) => o.value)).toContain('EnProgreso');
    expect(comp.statusOptions.map((o) => o.value)).toContain('Completada');
  });

  it('should call store.create with form values on submit in create mode', () => {
    const comp = createComponent(false);
    comp.form.setValue({
      title: 'New Task',
      description: 'Description',
      priority: 3,
      status: 'Pendiente',
    });
    comp.onSubmit();

    expect(mockTaskStore.create).toHaveBeenCalledWith({
      title: 'New Task',
      description: 'Description',
      priority: 3,
    });
    expect(router.navigate).toHaveBeenCalledWith(['/tasks']);
  });

  it('should call store.update with id and form values on submit in edit mode', async () => {
    const comp = createComponent(true);
    comp.form.patchValue({
      title: 'Updated Task',
      description: 'Updated desc',
      priority: 1,
      status: 'Completada',
    });

    comp.onSubmit();

    expect(mockTaskStore.update).toHaveBeenCalledWith({
      id: 1,
      dto: {
        title: 'Updated Task',
        description: 'Updated desc',
        priority: 1,
        status: 'Completada',
      },
    });
  });
});
