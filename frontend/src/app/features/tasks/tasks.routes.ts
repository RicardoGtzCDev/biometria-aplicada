import { Routes } from '@angular/router';
import { authCanMatch } from '../../core/guards/auth.guard';

export const TASKS_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'list',
    pathMatch: 'full',
  },
  {
    path: 'list',
    canActivate: [authCanMatch],
    loadComponent: () => import('./task-list/task-list.component').then(m => m.TaskListComponent),
  },
  {
    path: 'new',
    canActivate: [authCanMatch],
    loadComponent: () => import('./task-form/task-form.component').then(m => m.TaskFormComponent),
  },
  {
    path: ':id/edit',
    canActivate: [authCanMatch],
    loadComponent: () => import('./task-form/task-form.component').then(m => m.TaskFormComponent),
  },
  {
    path: ':id',
    canActivate: [authCanMatch],
    loadComponent: () => import('./task-detail/task-detail.component').then(m => m.TaskDetailComponent),
  },
];
