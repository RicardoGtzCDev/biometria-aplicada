import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { signal } from '@angular/core';
import { LoginComponent } from './login.component';
import { AuthStore } from '../../../core/stores/auth.store';

describe('LoginComponent', () => {
  let component: LoginComponent;

  const mockAuthStore = {
    login: jasmine.createSpy('login'),
    clearError: jasmine.createSpy('clearError'),
    loading: signal(false),
    error: signal<string | null>(null),
    isAuthenticated: signal(false),
    currentUser: signal(null),
  };

  beforeEach(async () => {
    mockAuthStore.login.calls.reset();
    mockAuthStore.clearError.calls.reset();

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: mockAuthStore },
      ],
    }).compileComponents();

    component = TestBed.createComponent(LoginComponent).componentInstance;
  });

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

  it('should call store.login with form values on submit', () => {
    component.form.setValue({ email: 'test@test.com', password: 'password123' });
    component.onSubmit();
    expect(mockAuthStore.login).toHaveBeenCalledWith({
      email: 'test@test.com',
      password: 'password123',
    });
  });

  it('should call store.clearError on submit', () => {
    component.form.setValue({ email: 'test@test.com', password: 'password123' });
    component.onSubmit();
    expect(mockAuthStore.clearError).toHaveBeenCalled();
  });
});
