import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { signal } from '@angular/core';
import { TaskDetailComponent } from './task-detail.component';
import { TaskStore } from '../../../core/stores/task.store';
import { Task } from '../../../shared/models/task.model';
import { Router } from '@angular/router';
import { NzModalService } from 'ng-zorro-antd/modal';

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
  let deleteSpy: jasmine.Spy;
  let navigateSpy: jasmine.Spy;
  let router: Router;

  // Create mock signals that can be updated
  const selectedTaskSignal = signal<Task | null>(MOCK_TASK);
  const loadingSignal = signal(false);
  const mockModal = {
    confirm: jasmine.createSpy('confirm'),
  };
  const mockMsg = {
    error: jasmine.createSpy('error'),
  };

  beforeEach(async () => {
    deleteSpy = jasmine.createSpy('delete');
    selectedTaskSignal.set(MOCK_TASK);
    loadingSignal.set(false);

    await TestBed.configureTestingModule({
      imports: [
        RouterTestingModule.withRoutes([]),
        TaskDetailComponent,
      ],
      providers: [
        // Provide a mock factory for TaskStore
        {
          provide: TaskStore,
          useValue: {
            selectedTask: selectedTaskSignal.asReadonly(),
            loading: loadingSignal.asReadonly(),
            error: signal<string | null>(null),
            loadTask: jasmine.createSpy('loadTask'),
            delete: deleteSpy,
            clearError: jasmine.createSpy('clearError'),
          },
        },
        {
          provide: 'ActivatedRoute',
          useValue: { snapshot: { paramMap: { get: () => '1' } } },
        },
        { provide: NzModalService, useValue: mockModal },
        { provide: 'NzMessageService', useValue: mockMsg },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    navigateSpy = spyOn(router, 'navigate');
    component = TestBed.createComponent(TaskDetailComponent).componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should navigate to /tasks after delete when confirmed', () => {
    selectedTaskSignal.set(MOCK_TASK);

    component.deleteTask();

    expect(mockModal.confirm).toHaveBeenCalled();
    const onOk = mockModal.confirm.calls.mostRecent().args[0]['nzOnOk'];
    onOk();
    expect(deleteSpy).toHaveBeenCalledWith(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/tasks']);
  });

  it('should not call store.delete when user cancels confirm', () => {
    selectedTaskSignal.set(MOCK_TASK);
    mockModal.confirm.calls.reset();

    component.deleteTask();

    expect(deleteSpy).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
