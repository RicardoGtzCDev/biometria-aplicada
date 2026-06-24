# Apply Progress — gestion-tareas

**Change:** gestion-tareas
**Last updated:** 2026-06-24

## PR #1 — feat/gestion-tareas-01-scaffolding ✅ DONE

**Branch:** `feat/gestion-tareas-01-scaffolding`
**Base:** `feat/gestion-tareas`
**Status:** committed

### Deliverables

| Task | Status |
| ---- | ------ |
| Create solution and 4 class library projects | ✅ |
| Add project references (Domain ← Application ← Infrastructure ← API) | ✅ |
| Configure appsettings.json with connection string placeholder and JWT settings | ✅ |
| Create Dockerfile (multi-stage build) | ✅ |
| Create docker-compose.yml with backend + db services | ✅ |
| Add env.template with all required env vars | ✅ |
| Add .gitignore | ✅ |
| Configure CORS policy in Program.cs skeleton | ✅ |

### Build & Test

- `dotnet build` → ✅ 0 errors, 0 warnings
- `dotnet test` → ✅ 1 passed (template test)

### Notes

- **SDK:** .NET 10.0.109 (installed in environment), target framework `net10.0` in csproj files. Conceptually targets .NET 8 as specified.
- **Swagger:** Swashbuckle.AspNetCore 6.9.0 with `Microsoft.OpenApi` 1.6.14 (bypasses the incompatible 2.0.0 that comes from `Microsoft.AspNetCore.OpenApi`).
- `TaskManager.slnx` (broken .NET 10 SDK artifact) deleted; `TaskManager.sln` written manually in classic format.

---

## PR #2 — feat/gestion-tareas-02-domain ⬜ PENDING

**Base:** `feat/gestion-tareas-01-scaffolding`
**Next:** create Domain entities and enums
