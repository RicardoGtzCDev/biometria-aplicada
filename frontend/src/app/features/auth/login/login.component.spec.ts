import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
        LoginComponent,
      ],
    }).compileComponents();

    component = TestBed.createComponent(LoginComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have invalid form when empty', () => {
    component.form.markAllAsTouched();
    expect(component.form.invalid).toBeTrue();
    expect(component.form.get('email')?.invalid).toBeTrue();
    expect(component.form.get('password')?.invalid).toBeTrue();
  });

  it('should have invalid form when email is missing', () => {
    component.form.setValue({ email: '', password: 'password123' });
    component.form.markAllAsTouched();
    expect(component.form.invalid).toBeTrue();
  });

  it('should have invalid form when email format is wrong', () => {
    component.form.setValue({ email: 'notanemail', password: 'password123' });
    component.form.markAllAsTouched();
    expect(component.form.get('email')?.errors?.['email']).toBeTruthy();
  });

  it('should have valid form with correct credentials', () => {
    component.form.setValue({ email: 'test@test.com', password: 'password123' });
    expect(component.form.valid).toBeTrue();
  });

  it('should call POST /api/auth/login on submit with valid form', () => {
    component.form.setValue({ email: 'test@test.com', password: 'password123' });
    component.onSubmit();

    const req = httpMock.expectOne('http://localhost:5000/api/auth/login');
    expect(req.request.method).toBe('POST');
  });
});