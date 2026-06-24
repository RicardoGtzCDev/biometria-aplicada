export type TaskState = 'Pendiente' | 'EnProgreso' | 'Completada';

export interface Task {
  id: number;
  title: string;
  description: string | null;
  status: TaskState;
  priority: number;
  createdAt: string;
  updatedAt: string;
  createdByUserId: number;
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  priority: number;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  status?: TaskState;
  priority?: number;
}

export interface TaskListQuery {
  page: number;
  pageSize: number;
  status?: string;
  priority?: number;
  title?: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}
