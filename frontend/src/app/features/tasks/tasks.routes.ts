import { Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth.guard';

export const TASKS_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'list',
    pathMatch: 'full',
  },
  {
    path: 'list',
    canActivate: [authGuard],
    loadComponent: () => import('./task-list/task-list.component').then(m => m.TaskListComponent),
  },
  {
    path: 'new',
    canActivate: [authGuard],
    loadComponent: () => import('./task-form/task-form.component').then(m => m.TaskFormComponent),
  },
  {
    path: ':id/edit',
    canActivate: [authGuard],
    data: { isEdit: true },
    loadComponent: () => import('./task-form/task-form.component').then(m => m.TaskFormComponent),
  },
  {
    path: ':id',
    canActivate: [authGuard],
    loadComponent: () => import('./task-detail/task-detail.component').then(m => m.TaskDetailComponent),
  },
];
