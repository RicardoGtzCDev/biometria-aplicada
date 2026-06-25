# Tasks — angular-signals

**Change:** angular-signals
**Phase:** tasks
**Based on:** spec.md

## Implementation Tasks

- [x] WU1: Crear `frontend/src/app/core/stores/auth.store.ts`
- [x] WU1: Crear `frontend/src/app/core/stores/task.store.ts`
- [x] WU1: Refactorizar `auth.service.ts` — stateless HTTP wrapper
- [x] WU1: Refactorizar `auth.guard.ts` — usa `AuthStore`
- [x] WU2: Refactorizar `LoginComponent` — stateless, consume `AuthStore`
- [x] WU2: Refactorizar `RegisterComponent` — stateless, consume `AuthStore`
- [x] WU2: Actualizar `login.component.spec.ts`
- [x] WU2: Actualizar `register.component.spec.ts`
- [x] WU3: Refactorizar `TaskListComponent` — stateless, consume `TaskStore`
- [x] WU3: Actualizar `task-list.component.spec.ts`
- [x] WU4: Refactorizar `TaskDetailComponent` — stateless, consume `TaskStore`
- [x] WU4: Refactorizar `TaskFormComponent` — stateless, consume `TaskStore`
- [x] WU4: Actualizar `task-detail.component.spec.ts`
- [x] WU4: Actualizar `task-form.component.spec.ts`
- [x] WU5: Refactorizar `App` component
- [x] WU5: Actualizar `app.spec.ts`
- [x] WU5: Verificar `npm list @ngrx/signals @angular-architects/ngrx-toolkit lodash-es`
- [x] WU5: `cd frontend && npx ng test --browsers=ChromeHeadless --watch=false`
- [x] WU5: Commit: `feat(frontend): NgRx SignalStore + Angular signals`

## WU Summary

| WU | Deliverable | Status |
|----|-------------|--------|
| 1 | `AuthStore` + `TaskStore` + auth guard refactor | ✅ |
| 2 | `LoginComponent` + `RegisterComponent` stateless | ✅ |
| 3 | `TaskListComponent` stateless + specs | ✅ |
| 4 | `TaskDetailComponent` + `TaskFormComponent` stateless + specs | ✅ |
| 5 | App refactor + verify + commit | ✅ |

**Total:** 41 frontend specs passing, 54 backend specs passing.
