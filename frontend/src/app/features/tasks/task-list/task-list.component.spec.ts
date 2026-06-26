import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { TaskListComponent } from './task-list.component';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzMessageService } from 'ng-zorro-antd/message';
import { TaskStore } from '@app/core/stores/task.store';
import { AuthStore } from '@app/core/stores/auth.store';
import { Task } from '@app/shared/models/task.model';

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
  let loadTasksSpy: jasmine.Spy;
  let setQuerySpy: jasmine.Spy;
  let deleteSpy: jasmine.Spy;
  let markListCleanSpy: jasmine.Spy;
  let listDirtySignal: ReturnType<typeof signal<boolean>>;

  const mockTaskStore = {
    tasks: signal<Task[]>([MOCK_TASK]),
    loading: signal(false),
    totalCount: signal(1),
    totalPages: signal(1),
    currentPage: signal(1),
    query: signal({ page: 1, pageSize: 10, title: '', status: '', priority: null as number | null }),
    listDirty: signal(false),
    loadTasks: jasmine.createSpy('loadTasks'),
    setQuery: jasmine.createSpy('setQuery'),
    delete: jasmine.createSpy('delete'),
    clearError: jasmine.createSpy('clearError'),
    markListClean: jasmine.createSpy('markListClean'),
    error: signal<string | null>(null),
  };
  listDirtySignal = mockTaskStore.listDirty as ReturnType<typeof signal<boolean>>;

  const mockAuthStore = {
    isAuthenticated: () => true,
  };

  const mockModal = {
    confirm: jasmine.createSpy('confirm'),
  };
  const mockMsg = {
    error: jasmine.createSpy('error'),
  };

  beforeEach(async () => {
    loadTasksSpy = mockTaskStore.loadTasks;
    setQuerySpy = mockTaskStore.setQuery;
    deleteSpy = mockTaskStore.delete;
    loadTasksSpy.calls.reset();
    setQuerySpy.calls.reset();
    deleteSpy.calls.reset();
    markListCleanSpy = mockTaskStore.markListClean;
    markListCleanSpy.calls.reset();
    listDirtySignal.set(false);

    await TestBed.configureTestingModule({
      imports: [TaskListComponent],
      providers: [
        provideRouter([]),
        { provide: TaskStore, useValue: mockTaskStore },
        { provide: AuthStore, useValue: mockAuthStore },
        { provide: NzModalService, useValue: mockModal },
        { provide: NzMessageService, useValue: mockMsg },
      ],
    }).compileComponents();

    component = TestBed.createComponent(TaskListComponent).componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display tasks from store', () => {
    const fixture = TestBed.createComponent(TaskListComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('table')).toBeTruthy();
  });

  it('should call store.setQuery and store.loadTasks on filter change', () => {
    component.filterForm.setValue({ title: 'filter', status: '', priority: null });
    component.onFilterChange();

    expect(setQuerySpy).toHaveBeenCalledWith({
      page: 1,
      title: 'filter',
      status: undefined,
      priority: undefined,
    });
    expect(loadTasksSpy).toHaveBeenCalled();
  });

  it('should call store.setQuery with page-1 on prevPage', () => {
    mockTaskStore.currentPage.set(2);
    mockTaskStore.totalPages.set(3);
    component.prevPage();

    expect(setQuerySpy).toHaveBeenCalledWith({ page: 1 });
  });

  it('should not call store.setQuery on prevPage when already on page 1', () => {
    mockTaskStore.currentPage.set(1);
    component.prevPage();

    expect(setQuerySpy).not.toHaveBeenCalled();
  });

  // ─── listDirty reload guard ───────────────────────────────────────────────

  it('should reload from API and mark list clean when listDirty is true', () => {
    listDirtySignal.set(true);
    component.ngOnInit();

    expect(markListCleanSpy).toHaveBeenCalled();
    expect(loadTasksSpy).toHaveBeenCalled();
  });

  it('should reload from API on page refresh (store empty)', () => {
    // Store has no tasks — simulating page refresh after store re-creation
    mockTaskStore.tasks.set([]);
    listDirtySignal.set(false);
    component.ngOnInit();

    expect(loadTasksSpy).toHaveBeenCalled();
  });

  it('should skip reload when listDirty is false and tasks exist (back-navigation)', () => {
    // Store has tasks from previous load — no need to reload on back-nav
    mockTaskStore.tasks.set([MOCK_TASK]);
    listDirtySignal.set(false);
    component.ngOnInit();

    expect(markListCleanSpy).not.toHaveBeenCalled();
    expect(loadTasksSpy).not.toHaveBeenCalled();
  });

  it('should sync filter form with store query on back-navigation (no reload)', () => {
    // Simulate returning from detail with a filtered query in the store
    mockTaskStore.query.set({ page: 2, pageSize: 10, title: 'report', status: 'Completada', priority: 1 });
    listDirtySignal.set(false);

    component.ngOnInit();

    expect(loadTasksSpy).not.toHaveBeenCalled();
    expect(component.filterForm.get('title')?.value).toBe('report');
    expect(component.filterForm.get('status')?.value).toBe('Completada');
    expect(component.filterForm.get('priority')?.value).toBe('1');
  });

  // ─── TaskStatusPipe integration ──────────────────────────────────────────

  it('should display "En Progreso" instead of raw "EnProgreso" in status badge', () => {
    const inProgressTask: Task = { ...MOCK_TASK, id: 2, title: 'In Progress Task', status: 'EnProgreso' };
    mockTaskStore.tasks.set([inProgressTask]);

    const fixture = TestBed.createComponent(TaskListComponent);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.badge-EnProgreso');
    expect(badge).toBeTruthy();
    expect(badge.textContent?.trim()).toBe('En progreso');
  });

  it('should call store.setQuery with page+1 on nextPage', () => {
    mockTaskStore.currentPage.set(1);
    mockTaskStore.totalPages.set(3);
    component.nextPage();

    expect(setQuerySpy).toHaveBeenCalledWith({ page: 2 });
  });

  it('should call store.delete with task id on deleteTask', () => {
    component.deleteTask(MOCK_TASK);

    expect(mockModal.confirm).toHaveBeenCalledWith(jasmine.objectContaining({
      nzTitle: '¿Eliminar tarea?',
      nzOkText: 'Eliminar',
      nzOkDanger: true,
    }));
    const onOk = mockModal.confirm.calls.mostRecent().args[0]['nzOnOk'];
    onOk();
    expect(deleteSpy).toHaveBeenCalledWith(1);
  });

  it('should not call store.delete when user cancels confirm', () => {
    component.deleteTask(MOCK_TASK);
    expect(deleteSpy).not.toHaveBeenCalled();
  });
});
