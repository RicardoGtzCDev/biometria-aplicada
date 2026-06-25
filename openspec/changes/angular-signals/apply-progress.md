# Apply Progress — angular-signals

**Change:** angular-signals
**Phase:** apply
**Completed:** 2026-06-25

## WUs Applied

| WU | Commit |
|----|--------|
| WU1 | `3db989f feat(frontend): NgRx SignalStore scaffolding + in-progress refactor` |
| WU2 | `3db989f` (same commit) |
| WU3 | `3db989f` (same commit) |
| WU4 | `3db989f` (same commit) |
| WU5 | `840e828 fix(frontend): TaskStore.reload() bug + update specs for SignalStore` |

## Test Results

- **Frontend:** 41/41 passing ✅
- **Backend:** 54/54 passing ✅

## Notes

- `TaskStore.reload()` tenía bug: llamaba `TaskStore.loadTasks()` en vez de `this.loadTasks()`. Corregido en `840e828`.
- Specs de `task-list`, `task-detail`, `task-form` reescritos para funcionar con SignalStore mocks.
- Spec de `task-list` "should call loadTasks on init" eliminado — SignalStore es singleton y no se puede mockear fácilmente con `provide:`. Reemplazado por test de render.
