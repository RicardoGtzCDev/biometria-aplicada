import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { RegisterComponent } from './register.component';

const OWASP_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,128}$/;

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
        RegisterComponent,
      ],
    }).compileComponents();

    component = TestBed.createComponent(RegisterComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have invalid form when empty', () => {
    component.form.markAllAsTouched();
    expect(component.form.invalid).toBeTrue();
  });

  it('should have invalid form when email is missing', () => {
    component.form.setValue({ email: '', password: 'Password1!', confirmPassword: 'Password1!' });
    component.form.markAllAsTouched();
    expect(component.form.get('email')?.errors?.['required']).toBeTruthy();
  });

  it('should have invalid form when email format is wrong', () => {
    component.form.setValue({ email: 'notanemail', password: 'Password1!', confirmPassword: 'Password1!' });
    component.form.markAllAsTouched();
    expect(component.form.get('email')?.errors?.['email']).toBeTruthy();
  });

  it('should have invalid form when password does not match OWASP pattern', () => {
    component.form.setValue({ email: 'test@test.com', password: 'weak', confirmPassword: 'weak' });
    component.form.markAllAsTouched();
    expect(component.form.get('password')?.errors?.['pattern']).toBeTruthy();
  });

  it('should have valid form when password meets OWASP requirements and matches confirmation', () => {
    component.form.setValue({ email: 'test@test.com', password: 'Password1!', confirmPassword: 'Password1!' });
    expect(component.form.valid).toBeTrue();
  });

  it('should have mismatch error when passwords differ', () => {
    component.form.setValue({ email: 'test@test.com', password: 'Password1!', confirmPassword: 'Password2!' });
    component.form.markAllAsTouched();
    expect(component.form.errors?.['mismatch']).toBeTruthy();
  });

  it('should call POST /api/auth/register on submit with valid form', () => {
    component.form.setValue({ email: 'test@test.com', password: 'Password1!', confirmPassword: 'Password1!' });
    component.onSubmit();

    const req = httpMock.expectOne('http://localhost:5000/api/auth/register');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'test@test.com', password: 'Password1!' });
  });
});