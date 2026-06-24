import { Routes } from '@angular/router';

export const TASKS_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'list',
    pathMatch: 'full',
  },
  {
    path: 'list',
    loadComponent: () => import('./task-list/task-list.component').then(m => m.TaskListComponent),
  },
  {
    path: 'new',
    loadComponent: () => import('./task-form/task-form.component').then(m => m.TaskFormComponent),
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./task-form/task-form.component').then(m => m.TaskFormComponent),
  },
  {
    path: ':id',
    loadComponent: () => import('./task-detail/task-detail.component').then(m => m.TaskDetailComponent),
  },
];
