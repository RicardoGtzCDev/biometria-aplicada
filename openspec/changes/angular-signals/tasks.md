# Tasks — angular-signals

**Change:** angular-signals
**Phase:** tasks
**Based on:** spec.md

## Implementation Tasks

- [ ] WU1: Crear `frontend/src/app/core/stores/auth.store.ts`
- [ ] WU1: Crear `frontend/src/app/core/stores/task.store.ts`
- [ ] WU1: Refactorizar `auth.service.ts` — stateless HTTP wrapper
- [ ] WU1: Refactorizar `auth.guard.ts` — usa `AuthStore`
- [ ] WU2: Refactorizar `LoginComponent` — stateless, consume `AuthStore`
- [ ] WU2: Refactorizar `RegisterComponent` — stateless, consume `AuthStore`
- [ ] WU2: Actualizar `login.component.spec.ts`
- [ ] WU2: Actualizar `register.component.spec.ts`
- [ ] WU3: Refactorizar `TaskListComponent` — stateless, consume `TaskStore`
- [ ] WU3: Actualizar `task-list.component.spec.ts`
- [ ] WU4: Refactorizar `TaskDetailComponent` — stateless, consume `TaskStore`
- [ ] WU4: Refactorizar `TaskFormComponent` — stateless, consume `TaskStore`
- [ ] WU4: Actualizar `task-detail.component.spec.ts`
- [ ] WU4: Actualizar `task-form.component.spec.ts`
- [ ] WU5: Refactorizar `App` component
- [ ] WU5: Actualizar `app.spec.ts`
- [ ] WU5: Verificar `npm list @ngrx/signals @angular-architects/ngrx-toolkit lodash-es`
- [ ] WU5: `cd frontend && npx ng test --browsers=ChromeHeadless --watch=false`
- [ ] WU5: Commit: `feat(frontend): NgRx SignalStore + Angular signals`
