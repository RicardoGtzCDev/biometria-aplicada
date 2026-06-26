import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Task,
  CreateTaskRequest,
  UpdateTaskRequest,
  TaskListQuery,
  PagedResult,
} from '../../shared/models/task.model';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);

  getAll(query: TaskListQuery): Observable<PagedResult<Task>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('pageSize', query.pageSize);

    if (query.title) params = params.set('title', query.title);
    if (query.status) params = params.set('status', query.status);
    if (query.priority != null) params = params.set('priority', query.priority);

    return this.http.get<PagedResult<Task>>(`${environment.apiUrl}/tasks`, { params });
  }

  getById(id: number): Observable<Task> {
    return this.http.get<Task>(`${environment.apiUrl}/tasks/${id}`);
  }

  create(dto: CreateTaskRequest): Observable<Task> {
    return this.http.post<Task>(`${environment.apiUrl}/tasks`, dto);
  }

  update(id: number, dto: UpdateTaskRequest): Observable<Task> {
    return this.http.patch<Task>(`${environment.apiUrl}/tasks/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/tasks/${id}`);
  }
}
