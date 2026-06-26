import { test, expect } from '@playwright/test';

const TEST_USER = {
  email: `e2e_${Date.now()}@test.com`,
  password: 'Test1234!',
};

const TASK = {
  title: 'Tarea E2E automatizada',
  description: 'Esta tarea fue creada por un test E2E de Playwright.',
  priority: '2',
};

const EDITED_TASK = {
  title: 'Tarea E2E editada',
  priority: '4',
};

/**
 * Happy-path E2E: register → login → create task → edit task →
 * verify changes in list → delete task → logout.
 *
 * Pre-condition: backend must be running (dotnet run) and accessible
 * at http://localhost:5000/api. The Angular dev server must be running
 * at http://localhost:4200.
 */
test.describe('Task Manager — Happy Path', () => {

  // ─── Register ─────────────────────────────────────────────────────────────

  test('should register a new user', async ({ page }) => {
    await page.goto('/auth/register');

    await page.getByLabel(/correo/i).fill(TEST_USER.email);
    await page.getByLabel(/contraseña/i).fill(TEST_USER.password);

    // Confirm password
    const confirmInput = page.locator('#confirmPassword, input[formcontrolname="confirmPassword"], [id="confirm"]').first();
    await confirmInput.fill(TEST_USER.password);

    await page.getByRole('button', { name: /crear cuenta/i }).click();

    // Should redirect to login after successful registration
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  // ─── Login ───────────────────────────────────────────────────────────────

  test('should login with the registered user', async ({ page }) => {
    await page.goto('/auth/login');

    await page.getByLabel(/correo/i).fill(TEST_USER.email);
    await page.getByLabel(/contraseña/i).fill(TEST_USER.password);

    await page.getByRole('button', { name: /iniciar sesión/i }).click();

    // Should redirect to task list after login
    await expect(page).toHaveURL(/\/tasks/);
    await expect(page.getByRole('heading', { name: /mis tareas/i })).toBeVisible();
  });

  // ─── Create task ────────────────────────────────────────────────────────

  test('should create a new task', async ({ page }) => {
    await page.goto('/tasks');

    await page.getByRole('button', { name: /nueva tarea/i }).click();
    await expect(page).toHaveURL(/\/tasks\/new/);

    await page.getByLabel(/título/i).fill(TASK.title);
    await page.getByLabel(/descripción/i).fill(TASK.description);
    await page.getByLabel(/prioridad/i).fill(TASK.priority);

    await page.getByRole('button', { name: /crear tarea/i }).click();

    // Should redirect to list and show the new task
    await expect(page).toHaveURL(/\/tasks/);
    await expect(page.getByText(TASK.title)).toBeVisible();
  });

  // ─── Verify task in list ────────────────────────────────────────────────

  test('should display created task in the list with correct data', async ({ page }) => {
    await page.goto('/tasks');

    const row = page.locator('table tbody tr').filter({ hasText: TASK.title });
    await expect(row).toBeVisible();

    // Verify status badge
    await expect(row.locator('.badge-Pendiente, .badge[class*="Pendiente"]')).toBeVisible();

    // Verify priority
    await expect(row.locator('.priority-high, .priority-value')).toBeVisible();
  });

  // ─── Edit task ─────────────────────────────────────────────────────────

  test('should edit task title, status and priority', async ({ page }) => {
    await page.goto('/tasks');

    // Click edit on the task
    const row = page.locator('table tbody tr').filter({ hasText: TASK.title });
    await row.getByRole('button', { name: /editar/i }).click();

    await expect(page).toHaveURL(/\/tasks\/\d+\/edit/);

    // Change title
    await page.getByLabel(/título/i).fill(EDITED_TASK.title);

    // Change priority
    await page.getByLabel(/prioridad/i).fill(EDITED_TASK.priority);

    // Change status to "Completada"
    await page.locator('select[formcontrolname="status"], #status').selectOption('Completada');

    await page.getByRole('button', { name: /guardar cambios/i }).click();

    // Should be back on the list
    await expect(page).toHaveURL(/\/tasks/);
  });

  // ─── Verify edited task in list ────────────────────────────────────────

  test('should show edited task data in the list', async ({ page }) => {
    await page.goto('/tasks');

    // Old title should not be there
    await expect(page.getByText(TASK.title)).not.toBeVisible();

    // New title should be there
    const row = page.locator('table tbody tr').filter({ hasText: EDITED_TASK.title });
    await expect(row).toBeVisible();

    // Status should be "Completada"
    await expect(row.locator('.badge-Completada, .badge[class*="Completada"]')).toBeVisible();
  });

  // ─── View task detail ───────────────────────────────────────────────────

  test('should show updated data in task detail', async ({ page }) => {
    await page.goto('/tasks');

    const row = page.locator('table tbody tr').filter({ hasText: EDITED_TASK.title });
    await row.locator('a', { hasText: EDITED_TASK.title }).click();

    await expect(page).toHaveURL(/\/tasks\/\d+/);

    await expect(page.getByRole('heading', { name: EDITED_TASK.title })).toBeVisible();

    // Status badge in detail
    await expect(page.locator('.badge-Completada, .badge[class*="Completada"]')).toBeVisible();
  });

  // ─── Delete task ───────────────────────────────────────────────────────

  test('should delete the task', async ({ page }) => {
    await page.goto('/tasks');

    const row = page.locator('table tbody tr').filter({ hasText: EDITED_TASK.title });
    await row.getByRole('button', { name: /eliminar/i }).click();

    // Confirm the dialog
    page.on('dialog', dialog => dialog.accept());
    await row.getByRole('button', { name: /eliminar/i }).click();

    // Task should disappear from the list
    await expect(page.getByText(EDITED_TASK.title)).not.toBeVisible();
  });

  // ─── Logout ───────────────────────────────────────────────────────────

  test('should logout and redirect to login', async ({ page }) => {
    await page.goto('/tasks');

    await page.getByRole('button', { name: /logout/i }).click();

    await expect(page).toHaveURL(/\/auth\/login/);

    // Tasks URL should redirect to login when not authenticated
    await page.goto('/tasks');
    await expect(page).toHaveURL(/\/auth\/login/);
  });
});
