import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, ActivatedRouteSnapshot, RouterStateSnapshot, UrlSegment, Route } from '@angular/router';
import { signal } from '@angular/core';
import { authGuard, guestGuard } from './auth.guard';
import { AuthStore } from '@app/core/stores/auth.store';

const mockRoute = {} as ActivatedRouteSnapshot;
const mockState = {
  url: '/tasks',
} as RouterStateSnapshot;
const mockRouteForMatch = {} as Route;
const mockSegments = [] as UrlSegment[];

describe('authGuard', () => {
  let router: Router;
  let authStore: ReturnType<typeof signal<boolean>>;

  const mockAuthStore = (isAuth: boolean) => ({
    isAuthenticated: signal(isAuth),
    currentUser: signal(null),
    loading: signal(false),
    error: signal<string | null>(null),
    login: jasmine.createSpy('login'),
    logout: jasmine.createSpy('logout'),
    clearError: jasmine.createSpy('clearError'),
    register: jasmine.createSpy('register'),
  });

  const runGuard = (isAuth: boolean) => {
    const store = mockAuthStore(isAuth);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: store },
      ],
    });
    router = TestBed.inject(Router);
    return { store, result: TestBed.runInInjectionContext(() => authGuard(mockRoute, mockState)) };
  };

  it('should return true when user is authenticated', () => {
    const { result } = runGuard(true);
    expect(result).toBeTrue();
  });

  it('should redirect to /auth/login when user is not authenticated', () => {
    const { result } = runGuard(false);
    expect(result).toEqual(router.createUrlTree(['/auth/login']));
  });
});

describe('guestGuard', () => {
  let router: Router;

  const mockAuthStore = (isAuth: boolean) => ({
    isAuthenticated: signal(isAuth),
    currentUser: signal(null),
    loading: signal(false),
    error: signal<string | null>(null),
    login: jasmine.createSpy('login'),
    logout: jasmine.createSpy('logout'),
    clearError: jasmine.createSpy('clearError'),
    register: jasmine.createSpy('register'),
  });

  const runGuard = (isAuth: boolean) => {
    const store = mockAuthStore(isAuth);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: store },
      ],
    });
    router = TestBed.inject(Router);
    return { result: TestBed.runInInjectionContext(() => guestGuard(mockRouteForMatch, mockSegments)) };
  };

  it('should return true when user is NOT authenticated (guest)', () => {
    const { result } = runGuard(false);
    expect(result).toBeTrue();
  });

  it('should redirect to /tasks when user is already authenticated', () => {
    const { result } = runGuard(true);
    expect(result).toEqual(router.createUrlTree(['/tasks']));
  });
});
