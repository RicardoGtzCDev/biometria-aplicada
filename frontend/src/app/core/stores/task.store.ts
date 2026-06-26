import { computed, inject } from '@angular/core';
import {
  signalStore,
  withState,
  withMethods,
  patchState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@ngrx/operators';
import { distinctUntilChanged } from 'rxjs';
import { isEqual } from 'lodash-es';
import { pipe, switchMap, tap } from 'rxjs';
import { TaskService } from '@app/core/services/task.service';
import {
  CreateTaskRequest,
  Task,
  TaskListQuery,
  UpdateTaskRequest,
} from '@app/shared/models/task.model';

type TaskState = {
  tasks: Task[];
  selectedTask: Task | null;
  loading: boolean;
  totalCount: number;
  query: TaskListQuery;
  error: string | null;
  /** Set to true after a mutation (create/update/delete) succeeds.
   *  The task-list reads this on init to decide whether to reload. */
  _listDirty: boolean;
};

const initialState: TaskState = {
  tasks: [],
  selectedTask: null,
  loading: false,
  totalCount: 0,
  query: { page: 1, pageSize: 10 },
  error: null,
  _listDirty: false,
};

export const TaskStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store) => {
    const taskService = inject(TaskService);

    return {
      // Selectors
      // tasks: store.tasks,
      // selectedTask: store.selectedTask,
      // loading: store.loading,
      // totalCount: store.totalCount,
      // query: store.query,

      // Computed selectors
      totalPages: computed(() => {
        const total = store.totalCount();
        const pageSize = store.query().pageSize;
        return Math.ceil(total / (pageSize || 10));
      }),
      currentPage: computed(() => store.query().page),

      loadTasks: rxMethod<TaskListQuery>(
        pipe(
          distinctUntilChanged((a, b) => isEqual(a, b)),
          switchMap((q) => {
            patchState(store, { loading: true, error: null });
            return taskService.getAll(q).pipe(
              tapResponse({
                next: (res) =>
                  patchState(store, {
                    tasks: res.items,
                    totalCount: res.totalCount,
                    loading: false,
                  }),
                error: (err: { message?: string }) =>
                  patchState(store, {
                    tasks: [],
                    loading: false,
                    error: err?.message ?? 'Error al cargar las tareas',
                  }),
              })
            );
          })
        )
      ),

      loadTask: rxMethod<number>(
        pipe(
          switchMap((id) => {
            patchState(store, { loading: true, error: null });
            return taskService.getById(id).pipe(
              tapResponse({
                next: (task) =>
                  patchState(store, { selectedTask: task, loading: false }),
                error: (err: { message?: string }) =>
                  patchState(store, {
                    selectedTask: null,
                    loading: false,
                    error: err?.message ?? 'Tarea no encontrada',
                  }),
              })
            );
          })
        )
      ),

      create: rxMethod<CreateTaskRequest>(
        pipe(
          switchMap((dto) => {
            patchState(store, { error: null });
            return taskService.create(dto).pipe(
              tapResponse({
                next: (task) =>
                  patchState(store, {
                    tasks: [task, ...store.tasks()],
                    totalCount: store.totalCount() + 1,
                  }),
                error: (err: { message?: string }) =>
                  patchState(store, {
                    error: err?.message ?? 'Error al crear la tarea',
                  }),
              })
            );
          })
        )
      ),

      update: rxMethod<{ id: number; dto: UpdateTaskRequest }>(
        pipe(
          switchMap(({ id, dto }) => {
            patchState(store, { error: null });
            return taskService.update(id, dto).pipe(
              tapResponse({
                next: (updated) => {
                  const selected = store.selectedTask();
                  const newSelected =
                    selected !== null && selected.id === id
                      ? updated
                      : selected;
                  patchState(store, {
                    tasks: store.tasks().map((t) =>
                      t.id === id ? updated : t
                    ),
                    selectedTask: newSelected,
                    // No _listDirty: store is already updated in memory.
                    // ngOnInit will show this data without a reload.
                  });
                },
                error: (err: { message?: string }) =>
                  patchState(store, {
                    error: err?.message ?? 'Error al actualizar la tarea',
                  }),
              })
            );
          })
        )
      ),

      delete: rxMethod<number>(
        pipe(
          switchMap((id) => {
            patchState(store, { error: null });
            return taskService.delete(id).pipe(
              tapResponse({
                next: () =>
                  patchState(store, {
                    tasks: store.tasks().filter((t) => t.id !== id),
                    totalCount: store.totalCount() - 1,
                    _listDirty: true,
                  }),
                error: (err: { message?: string }) =>
                  patchState(store, {
                    error: err?.message ?? 'Error al eliminar la tarea',
                  }),
              })
            );
          })
        )
      ),

      setQuery(query: Partial<TaskListQuery>): void {
        patchState(store, { query: { ...store.query(), ...query } });
      },

      clearSelected(): void {
        patchState(store, { selectedTask: null, error: null });
      },

      clearError(): void {
        patchState(store, { error: null });
      },

      clearTasks(): void {
        patchState(store, {
          tasks: [],
          selectedTask: null,
          totalCount: 0,
          loading: false,
          error: null,
          _listDirty: false,
        });
      },

      /** Called by task-list to consume the dirty flag after reloading. */
      markListClean(): void {
        patchState(store, { _listDirty: false });
      },

      /** Selector — true when tasks were mutated since last load. */
      listDirty: store._listDirty,

      clearQuery(): void {
        patchState(store, { query: { page: 1, pageSize: 10 } });
      },

      reload(): void {
        this.loadTasks(store.query());
      },
    };
  })
);
