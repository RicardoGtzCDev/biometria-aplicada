import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { AuthStore } from './auth.store';
import { TaskStore } from './task.store';
import { AuthService } from '../services/auth.service';

describe('AuthStore', () => {
  let clearTasksSpy: jasmine.Spy;
  let clearQuerySpy: jasmine.Spy;

  const mockTaskStore = {
    tasks: signal([]),
    selectedTask: signal(null),
    clearTasks: jasmine.createSpy('clearTasks'),
    clearQuery: jasmine.createSpy('clearQuery'),
    clearError: jasmine.createSpy('clearError'),
    loadTasks: jasmine.createSpy('loadTasks'),
    setQuery: jasmine.createSpy('setQuery'),
    query: signal({ page: 1, pageSize: 10 }),
    listDirty: signal(false),
  };

  const mockAuthService = jasmine.createSpyObj('AuthService', [
    'login',
    'register',
    'logout',
    'getToken',
    'setToken',
    'validateSession',
  ]);

  beforeEach(() => {
    clearTasksSpy = mockTaskStore.clearTasks;
    clearQuerySpy = mockTaskStore.clearQuery;
    clearTasksSpy.calls.reset();
    clearQuerySpy.calls.reset();

    // getToken returns null so validateSession short-circuits on init
    mockAuthService.getToken.and.returnValue(null);
    mockAuthService.validateSession.and.returnValue(of(null));

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: TaskStore, useValue: mockTaskStore },
        { provide: AuthService, useValue: mockAuthService },
      ],
    });
  });

  // ─── logout ────────────────────────────────────────────────────────────────

  describe('logout()', () => {
    it('should call taskStore.clearTasks()', () => {
      const authStore = TestBed.inject(AuthStore);
      authStore.logout();
      expect(clearTasksSpy).toHaveBeenCalled();
    });

    it('should call taskStore.clearQuery()', () => {
      const authStore = TestBed.inject(AuthStore);
      authStore.logout();
      expect(clearQuerySpy).toHaveBeenCalled();
    });

    it('should set isAuthenticated to false', () => {
      const authStore = TestBed.inject(AuthStore);
      authStore.logout();
      expect(authStore.isAuthenticated()).toBeFalse();
    });

    it('should set currentUser to null', () => {
      const authStore = TestBed.inject(AuthStore);
      authStore.logout();
      expect(authStore.currentUser()).toBeNull();
    });
  });

  // ─── clearError ────────────────────────────────────────────────────────────

  describe('clearError()', () => {
    it('should set error to null', () => {
      const authStore = TestBed.inject(AuthStore);
      authStore.clearError();
      expect(authStore.error()).toBeNull();
    });
  });
});
