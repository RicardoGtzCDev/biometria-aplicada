import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { TaskDetailComponent } from './task-detail.component';
import { Task } from '../../../shared/models/task.model';
import { ActivatedRoute } from '@angular/router';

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
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
        TaskDetailComponent,
      ],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => '1' } } },
        },
      ],
    }).compileComponents();

    component = TestBed.createComponent(TaskDetailComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have task as null on init', () => {
    expect(component.task).toBeNull();
  });

  it('should call GET /api/tasks/:id and populate task on init', () => {
    component.ngOnInit();

    const req = httpMock.expectOne('http://localhost:5000/api/tasks/1');
    expect(req.request.method).toBe('GET');
    req.flush(MOCK_TASK);

    expect(component.task).toBeTruthy();
    expect(component.task?.title).toBe('Detail Task');
  });

  it('should set task to null on load error', () => {
    component.ngOnInit();

    const req = httpMock.expectOne('http://localhost:5000/api/tasks/1');
    req.flush('Not found', { status: 404, statusText: 'Not Found' });

    expect(component.task).toBeNull();
  });
});