import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { AuthStore } from '../stores/auth.store';

/**
 * Guard for protected routes (canActivate + canMatch).
 * Redirects to /auth/login if the user is not authenticated.
 */
export const authGuard: CanActivateFn = () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  if (authStore.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/auth/login']);
};

export const authCanMatch: CanMatchFn = () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  if (authStore.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/auth/login']);
};

/**
 * Guard for guest-only routes (login, register).
 * Redirects to /tasks if the user is already authenticated.
 */
export const guestGuard: CanMatchFn = () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  if (authStore.isAuthenticated()) {
    return router.createUrlTree(['/tasks']);
  }
  return true;
};
