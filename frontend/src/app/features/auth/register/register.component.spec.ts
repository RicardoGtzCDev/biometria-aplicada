import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { signal } from '@angular/core';
import { RegisterComponent } from './register.component';
import { AuthStore } from '../../../core/stores/auth.store';

const OWASP_PASSWORD =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,128}$/;

describe('RegisterComponent', () => {
  let component: RegisterComponent;

  const mockAuthStore = {
    register: jasmine.createSpy('register'),
    clearError: jasmine.createSpy('clearError'),
    loading: signal(false),
    error: signal<string | null>(null),
    isAuthenticated: signal(false),
    currentUser: signal(null),
  };

  beforeEach(async () => {
    mockAuthStore.register.calls.reset();
    mockAuthStore.clearError.calls.reset();

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, RegisterComponent],
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: mockAuthStore },
      ],
    }).compileComponents();

    component = TestBed.createComponent(RegisterComponent).componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have invalid form when empty', () => {
    component.form.markAllAsTouched();
    expect(component.form.invalid).toBeTrue();
  });

  it('should have invalid form when email is missing', () => {
    component.form.setValue({
      email: '',
      password: 'Password1!',
      confirmPassword: 'Password1!',
    });
    component.form.markAllAsTouched();
    expect(component.form.get('email')?.errors?.['required']).toBeTruthy();
  });

  it('should have invalid form when email format is wrong', () => {
    component.form.setValue({
      email: 'notanemail',
      password: 'Password1!',
      confirmPassword: 'Password1!',
    });
    component.form.markAllAsTouched();
    expect(component.form.get('email')?.errors?.['email']).toBeTruthy();
  });

  it('should have invalid form when password does not match OWASP pattern', () => {
    component.form.setValue({
      email: 'test@test.com',
      password: 'weak',
      confirmPassword: 'weak',
    });
    component.form.markAllAsTouched();
    expect(component.form.get('password')?.errors?.['pattern']).toBeTruthy();
  });

  it('should have valid form when password meets OWASP requirements and matches confirmation', () => {
    component.form.setValue({
      email: 'test@test.com',
      password: 'Password1!',
      confirmPassword: 'Password1!',
    });
    expect(component.form.valid).toBeTrue();
  });

  it('should have mismatch error when passwords differ', () => {
    component.form.setValue({
      email: 'test@test.com',
      password: 'Password1!',
      confirmPassword: 'Password2!',
    });
    component.form.markAllAsTouched();
    expect(component.form.errors?.['mismatch']).toBeTruthy();
  });

  it('should call store.register with form values on submit', () => {
    component.form.setValue({
      email: 'test@test.com',
      password: 'Password1!',
      confirmPassword: 'Password1!',
    });
    component.onSubmit();
    expect(mockAuthStore.register).toHaveBeenCalledWith({
      email: 'test@test.com',
      password: 'Password1!',
    });
  });

  it('should call store.clearError on submit', () => {
    component.form.setValue({
      email: 'test@test.com',
      password: 'Password1!',
      confirmPassword: 'Password1!',
    });
    component.onSubmit();
    expect(mockAuthStore.clearError).toHaveBeenCalled();
  });
});
