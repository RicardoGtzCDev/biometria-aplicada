import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { TaskFormComponent } from './task-form.component';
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
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
        TaskFormComponent,
      ],
    }).compileComponents();

    component = TestBed.createComponent(TaskFormComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start in create mode', () => {
    expect(component.isEdit).toBeFalse();
  });

  it('should have invalid form when title is empty', () => {
    component.form.markAllAsTouched();
    expect(component.form.invalid).toBeTrue();
    expect(component.form.get('title')?.invalid).toBeTrue();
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
    expect(component.form.valid).toBeTrue();
  });

  it('should have invalid form when priority is out of range', () => {
    component.form.setValue({
      title: 'Valid title',
      description: '',
      priority: 0,
      status: 'Pendiente',
    });
    component.form.markAllAsTouched();
    expect(component.form.get('priority')?.invalid).toBeTrue();
  });

  it('should call POST /api/tasks on submit in create mode', () => {
    component.form.setValue({
      title: 'New Task',
      description: 'Description',
      priority: 3,
      status: 'Pendiente',
    });
    component.onSubmit();

    const req = httpMock.expectOne('http://localhost:5000/api/tasks');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      title: 'New Task',
      description: 'Description',
      priority: 3,
    });
  });

  it('should have 3 status options', () => {
    expect(component.statusOptions).toHaveSize(3);
    expect(component.statusOptions.map(o => o.value)).toContain('Pendiente');
    expect(component.statusOptions.map(o => o.value)).toContain('EnProgreso');
    expect(component.statusOptions.map(o => o.value)).toContain('Completada');
  });
});