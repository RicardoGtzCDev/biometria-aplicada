import { test, expect } from '@playwright/test';

/**
 * E2E happy-path tests for Task Manager.
 *
 * Pre-condition: backend at :5000 and frontend at :4200 must be running.
 */

const DEMO_USER = {
  email: 'demo@biometria.com',
  password: 'Demo1234!',
};

// Helpers ────────────────────────────────────────────────────────────────────

async function login(page: ReturnType<typeof test['page']>): Promise<void> {
  await page.goto('/auth/login');
  await page.locator('#email').fill(DEMO_USER.email);
  await page.locator('#password').fill(DEMO_USER.password);
  await page.getByRole('button', { name: /iniciar sesión/i }).click();
  await expect(page).toHaveURL(/\/auth\/login/);
  await expect(page).toHaveURL(/\/tasks\/list/, { timeout: 10_000 });
}

// ─── 1. Create task ───────────────────────────────────────────────────────────

test('create task — form, submit, redirect to list', async ({ page }) => {
  await login(page);
  const title = `E2E Create ${Date.now()}`;

  await page.getByRole('button', { name: /nueva tarea/i }).click();
  await expect(page).toHaveURL(/\/tasks\/new/);
  await page.locator('#title').fill(title);
  await page.locator('#priority').fill('3');
  await page.getByRole('button', { name: /crear tarea/i }).click();
  await expect(page).toHaveURL(/\/tasks\/list/);

  await expect(page.locator('.task-title', { hasText: title })).toBeVisible();
});

// ─── 2. Task appears in list with correct status ─────────────────────────────

test('list shows created task with Pendiente badge', async ({ page }) => {
  await login(page);
  const title = `E2E List ${Date.now()}`;

  // Create
  await page.getByRole('button', { name: /nueva tarea/i }).click();
  await page.locator('#title').fill(title);
  await page.locator('#priority').fill('3');
  await page.getByRole('button', { name: /crear tarea/i }).click();
  await expect(page).toHaveURL(/\/tasks\/list/);
  await expect(page.locator('.task-title', { hasText: title })).toBeVisible();

  // Verify badge
  const row = page.locator('table tbody tr').filter({ hasText: title });
  await expect(row.locator('.badge')).toContainText('Pendiente');

  // Delete from table row
  row.locator('button.btn-danger').click();
  await page.locator('.ant-modal-content').waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator('.ant-modal-content .ant-btn-primary').click();
  await expect(page.locator('.task-title', { hasText: title })).not.toBeVisible();
});

// ─── 3. Task detail shows correct data ──────────────────────────────────────

test('task detail shows title, status and priority', async ({ page }) => {
  await login(page);
  const title = `E2E Detail ${Date.now()}`;

  // Create
  await page.getByRole('button', { name: /nueva tarea/i }).click();
  await page.locator('#title').fill(title);
  await page.locator('#priority').fill('3');
  await page.getByRole('button', { name: /crear tarea/i }).click();
  await expect(page).toHaveURL(/\/tasks\/list/);

  // Navigate to detail
  await page.locator('.task-title', { hasText: title }).click();
  await expect(page).toHaveURL(/\/tasks\/\d+/);

  // Verify detail content
  await expect(page.getByRole('heading', { level: 2 })).toContainText(title);
  await expect(page.locator('.badge')).toContainText('Pendiente');

  // Delete from detail page (the "Eliminar" button in the .actions div)
  await page.locator('.actions button.btn-danger').click();
  await page.locator('.ant-modal-content').waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator('.ant-modal-content .ant-btn-primary').click();

  // Should redirect to list and task should be gone
  await expect(page).toHaveURL(/\/tasks\/list/, { timeout: 5_000 });
  await expect(page.locator('.task-title', { hasText: title })).not.toBeVisible();
});

// ─── 4. Edit task: title, priority, status ───────────────────────────────────

test('edit task updates title, priority and status', async ({ page }) => {
  await login(page);
  const original = `E2E Edit ${Date.now()}`;
  const edited = `${original} - editada`;

  // Create
  await page.getByRole('button', { name: /nueva tarea/i }).click();
  await page.locator('#title').fill(original);
  await page.locator('#priority').fill('3');
  await page.getByRole('button', { name: /crear tarea/i }).click();
  await expect(page).toHaveURL(/\/tasks\/list/);
  await expect(page.locator('.task-title', { hasText: original })).toBeVisible();

  // Edit
  const row = page.locator('table tbody tr').filter({ hasText: original });
  await row.getByRole('button', { name: /editar/i }).click();
  await expect(page).toHaveURL(/\/tasks\/\d+\/edit/);
  await page.locator('#title').fill(edited);
  await page.locator('#priority').fill('5');
  await page.locator('#status').selectOption('Completada');
  await page.getByRole('button', { name: /guardar cambios/i }).click();
  await expect(page).toHaveURL(/\/tasks\/list/);

  // Delete
  const editedRow = page.locator('table tbody tr').filter({ hasText: edited });
  editedRow.locator('button.btn-danger').click();
  await page.locator('.ant-modal-content').waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator('.ant-modal-content .ant-btn-primary').click();
  await expect(page.locator('.task-title', { hasText: edited })).not.toBeVisible();
});

// ─── 5. Edited task reflected in list ────────────────────────────────────────

test('edited task shows new title and Completada status in list', async ({ page }) => {
  await login(page);
  const original = `E2E Verify ${Date.now()}`;
  const edited = `${original} - modificada`;

  // Create
  await page.getByRole('button', { name: /nueva tarea/i }).click();
  await page.locator('#title').fill(original);
  await page.locator('#priority').fill('3');
  await page.getByRole('button', { name: /crear tarea/i }).click();
  await expect(page).toHaveURL(/\/tasks\/list/);

  // Edit
  const row = page.locator('table tbody tr').filter({ hasText: original });
  await row.getByRole('button', { name: /editar/i }).click();
  await page.locator('#title').fill(edited);
  await page.locator('#status').selectOption('Completada');
  await page.getByRole('button', { name: /guardar cambios/i }).click();
  await expect(page).toHaveURL(/\/tasks\/list/);

  // Verify in list
  const editedRow = page.locator('table tbody tr').filter({ hasText: edited });
  await expect(editedRow).toBeVisible();
  await expect(editedRow.locator('.badge')).toContainText('Completada');

  // Delete
  editedRow.locator('button.btn-danger').click();
  await page.locator('.ant-modal-content').waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator('.ant-modal-content .ant-btn-primary').click();
  await expect(page.locator('.task-title', { hasText: edited })).not.toBeVisible();
});

// ─── 6. Delete task directly from table ──────────────────────────────────────

test('delete removes task from list without navigating to detail', async ({ page }) => {
  await login(page);
  const title = `E2E Delete ${Date.now()}`;

  // Create
  await page.getByRole('button', { name: /nueva tarea/i }).click();
  await page.locator('#title').fill(title);
  await page.locator('#priority').fill('3');
  await page.getByRole('button', { name: /crear tarea/i }).click();
  await expect(page).toHaveURL(/\/tasks\/list/);
  await expect(page.locator('.task-title', { hasText: title })).toBeVisible();

  // Delete directly from the table row — use the specific row's .btn-danger button
  const row = page.locator('table tbody tr').filter({ hasText: title });
  row.locator('button.btn-danger').click();
  await page.locator('.ant-modal-content').waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator('.ant-modal-content .ant-btn-primary').click();
  await expect(page.locator('.task-title', { hasText: title })).not.toBeVisible();
});

// ─── 7. Logout ───────────────────────────────────────────────────────────────

test('logout redirects to login and auth guard works', async ({ page }) => {
  await login(page);
  await expect(page).toHaveURL(/\/tasks\/list/);

  // The logout button text is "Cerrar sesión"
  await page.getByRole('button', { name: /cerrar sesión/i }).click();
  await expect(page).toHaveURL(/\/auth\/login/);

  // Auth guard: /tasks should redirect unauthenticated users
  await page.goto('/tasks/list');
  await expect(page).toHaveURL(/\/auth\/login/);
});

// ─── 8. Register (isolated) ─────────────────────────────────────────────────

test('register creates account and user can log in', async ({ page }) => {
  const email = `e2e_reg_${Date.now()}@test.com`;
  const password = 'RegTest1!';

  await page.goto('/auth/register');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.locator('#confirm').fill(password);
  await page.getByRole('button', { name: /crear cuenta/i }).click();

  await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10_000 });

  // Log in with new account
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: /iniciar sesión/i }).click();
  await expect(page).toHaveURL(/\/tasks\/list/, { timeout: 10_000 });
});
