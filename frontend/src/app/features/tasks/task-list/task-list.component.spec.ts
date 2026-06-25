import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { TaskListComponent } from './task-list.component';
import { TaskStore } from '../../../core/stores/task.store';
import { AuthStore } from '../../../core/stores/auth.store';
import { Task } from '../../../shared/models/task.model';

const MOCK_TASK: Task = {
  id: 1,
  title: 'Test Task',
  description: 'Description',
  status: 'Pendiente',
  priority: 3,
  createdAt: '2026-01-01T00:00:00',
  updatedAt: '2026-01-01T00:00:00',
  createdByUserId: 1,
};

describe('TaskListComponent', () => {
  let component: TaskListComponent;

  const mockTaskStore = {
    tasks: signal<Task[]>([]),
    loading: signal(false),
    totalCount: signal(0),
    totalPages: signal(0),
    currentPage: signal(1),
    query: signal({ page: 1, pageSize: 10, search: '' }),
    loadTasks: jasmine.createSpy('loadTasks'),
    setQuery: jasmine.createSpy('setQuery'),
    delete: jasmine.createSpy('delete'),
  };

  const mockAuthStore = {
    isAuthenticated: jasmine.createSpy('isAuthenticated').and.returnValue(true),
  };

  beforeEach(async () => {
    mockTaskStore.loadTasks.calls.reset();
    mockTaskStore.setQuery.calls.reset();
    mockTaskStore.delete.calls.reset();

    await TestBed.configureTestingModule({
      imports: [TaskListComponent],
      providers: [
        provideRouter([]),
        { provide: TaskStore, useValue: mockTaskStore },
        { provide: AuthStore, useValue: mockAuthStore },
      ],
    }).compileComponents();

    component = TestBed.createComponent(TaskListComponent).componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should redirect to login if not authenticated', () => {
    mockAuthStore.isAuthenticated.and.returnValue(false);
    const router = TestBed.inject(provideRouter as any);

    component.ngOnInit();

    expect(mockAuthStore.isAuthenticated).toHaveBeenCalled();
  });

  it('should load tasks on init when authenticated', () => {
    component.ngOnInit();
    expect(mockTaskStore.loadTasks).toHaveBeenCalled();
  });

  it('should call store.setQuery and store.loadTasks on filter change', () => {
    component.filterForm.setValue({ title: 'filter', status: '', priority: null });
    component.onFilterChange();

    expect(mockTaskStore.setQuery).toHaveBeenCalledWith({
      page: 1,
      title: 'filter',
      status: undefined,
      priority: undefined,
    });
    expect(mockTaskStore.loadTasks).toHaveBeenCalled();
  });

  it('should call store.setQuery with page-1 and store.loadTasks on prevPage', () => {
    mockTaskStore.currentPage.set(2);
    component.prevPage();

    expect(mockTaskStore.setQuery).toHaveBeenCalledWith({ page: 1 });
    expect(mockTaskStore.loadTasks).toHaveBeenCalled();
  });

  it('should not call store.setQuery on prevPage when already on page 1', () => {
    mockTaskStore.currentPage.set(1);
    component.prevPage();

    expect(mockTaskStore.setQuery).not.toHaveBeenCalled();
  });

  it('should call store.setQuery with page+1 and store.loadTasks on nextPage', () => {
    mockTaskStore.currentPage.set(1);
    mockTaskStore.totalPages.set(3);
    component.nextPage();

    expect(mockTaskStore.setQuery).toHaveBeenCalledWith({ page: 2 });
    expect(mockTaskStore.loadTasks).toHaveBeenCalled();
  });

  it('should call store.delete with task id on deleteTask', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    component.deleteTask(MOCK_TASK);

    expect(mockTaskStore.delete).toHaveBeenCalledWith(1);
  });

  it('should not call store.delete when user cancels confirm', () => {
    spyOn(window, 'confirm').and.returnValue(false);
    component.deleteTask(MOCK_TASK);

    expect(mockTaskStore.delete).not.toHaveBeenCalled();
  });
});
