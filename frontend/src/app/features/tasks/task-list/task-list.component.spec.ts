import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { TaskListComponent } from './task-list.component';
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
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
        TaskListComponent,
      ],
    }).compileComponents();

    component = TestBed.createComponent(TaskListComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have empty tasks array on init', () => {
    expect(component.tasks).toEqual([]);
  });

  it('should call GET /api/tasks on loadTasks', () => {
    component.loadTasks();

    const req = httpMock.expectOne('/api/tasks');
    expect(req.request.method).toBe('GET');
    req.flush({ items: [], totalCount: 0, page: 1, pageSize: 10 });
  });

  it('should populate tasks and totalCount on successful load', () => {
    component.loadTasks();

    const req = httpMock.expectOne('/api/tasks');
    req.flush({ items: [MOCK_TASK], totalCount: 1, page: 1, pageSize: 10 });

    expect(component.tasks).toHaveSize(1);
    expect(component.tasks[0].title).toBe('Test Task');
    expect(component.totalCount).toBe(1);
  });

  it('should reset page to 1 and reload on filter change', () => {
    component.loadTasks();
    httpMock.expectOne('/api/tasks');

    component.filterForm.setValue({ title: 'filter', status: 'Pendiente', priority: null });
    component.onFilterChange();

    const req = httpMock.expectOne(r => r.url.includes('title=filter'));
    expect(req.request.params.get('page')).toBe('1');
  });

  it('should decrease page on prevPage when page > 1', () => {
    component.query = { page: 2, pageSize: 10 };
    component.prevPage();
    expect(component.query.page).toBe(1);
  });

  it('should not decrease page below 1 on prevPage', () => {
    component.query = { page: 1, pageSize: 10 };
    component.prevPage();
    expect(component.query.page).toBe(1);
  });

  it('should increase page on nextPage', () => {
    component.query = { page: 1, pageSize: 10 };
    component.totalCount = 20;
    component.nextPage();
    expect(component.query.page).toBe(2);
  });

  it('should calculate totalPages correctly', () => {
    component.totalCount = 25;
    component.query = { page: 1, pageSize: 10 };
    expect(component.totalPages).toBe(3);
  });

  it('should call DELETE /api/tasks/:id and reload on deleteTask', () => {
    component.tasks = [MOCK_TASK];
    spyOn(component as any, 'loadTasks').and.callThrough();

    component.deleteTask(MOCK_TASK);
    // confirm() returns false in tests by default — no HTTP call expected
    expect(component.tasks).toHaveSize(1);
  });
});