import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, ActivatedRoute } from '@angular/router';
import { signal } from '@angular/core';
import { TaskDetailComponent } from './task-detail.component';
import { TaskStore } from '../../../core/stores/task.store';
import { Task } from '../../../shared/models/task.model';

const MOCK_TASK: Task = {
  id: 1,
  title: 'Detail Task',
  description: 'Detail description',
  status: 'Completada',
  priority: 1,
  createdAt: '2026-01-01T00:00:00',
  updatedAt: '2026-01-02T00:00:00',
  createdByUserId: 1,
};

describe('TaskDetailComponent', () => {
  let component: TaskDetailComponent;
  let router: jasmine.SpyObj<Router>;

  const mockTaskStore = {
    selectedTask: signal<Task | null>(null),
    loading: signal(false),
    loadTask: jasmine.createSpy('loadTask'),
    delete: jasmine.createSpy('delete'),
  };

  beforeEach(async () => {
    mockTaskStore.loadTask.calls.reset();
    mockTaskStore.delete.calls.reset();
    mockTaskStore.selectedTask.set(null);
    mockTaskStore.loading.set(false);

    router = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [TaskDetailComponent],
      providers: [
        provideRouter([]),
        { provide: TaskStore, useValue: mockTaskStore },
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => '1' } } },
        },
      ],
    }).compileComponents();

    component = TestBed.createComponent(TaskDetailComponent).componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call store.loadTask with id from route on init', () => {
    component.ngOnInit();
    expect(mockTaskStore.loadTask).toHaveBeenCalledWith(1);
  });

  it('should navigate to /tasks after delete when confirmed', () => {
    mockTaskStore.selectedTask.set(MOCK_TASK);
    spyOn(window, 'confirm').and.returnValue(true);

    component.deleteTask();

    expect(mockTaskStore.delete).toHaveBeenCalledWith(1);
    expect(router.navigate).toHaveBeenCalledWith(['/tasks']);
  });

  it('should not call store.delete when user cancels confirm', () => {
    mockTaskStore.selectedTask.set(MOCK_TASK);
    spyOn(window, 'confirm').and.returnValue(false);

    component.deleteTask();

    expect(mockTaskStore.delete).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
