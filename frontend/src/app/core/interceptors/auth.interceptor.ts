import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '@app/core/services/auth.service';
import { TaskStore } from '@app/core/stores/task.store';
import { AuthStore } from '@app/core/stores/auth.store';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.getToken();

  const cloned = req.clone({
    setHeaders: token ? { Authorization: `Bearer ${token}` } : {},
  });

  return next(cloned).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401) {
        const taskStore = inject(TaskStore);
        const authStore = inject(AuthStore);
        taskStore.clearError();
        authStore.logout();
      }
      return throwError(() => err);
    })
  );
};
