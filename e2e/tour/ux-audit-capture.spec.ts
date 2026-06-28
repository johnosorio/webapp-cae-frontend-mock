import { test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const DIR = 'test-results/ux-audit-after';

async function loginAdmin(page: any) {
  await page.goto('/login');
  await page.waitForLoadState('load');
  await page.waitForTimeout(1500);
  const btn = page.getByRole('button').filter({ hasText: /Admin/i });
  if (await btn.count() > 0) await btn.first().click({ force: true });
  else await page.getByRole('button', { name: 'Entrar' }).nth(1).click({ force: true });
  await page.waitForURL('**/dashboard', { timeout: 30000 });
  await page.waitForTimeout(2000);
}

test('capture-login', async ({ page }) => {
  await page.goto('/login');
  await page.waitForLoadState('load');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${DIR}/01-login.png`, fullPage: true });
});

test('capture-dashboard', async ({ page }) => {
  await loginAdmin(page);
  await page.screenshot({ path: `${DIR}/02-dashboard.png`, fullPage: true });
});

test('capture-proveedores', async ({ page }) => {
  await loginAdmin(page);
  await page.goto('/proveedores');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${DIR}/03-proveedores.png`, fullPage: true });
});

test('capture-ficha', async ({ page }) => {
  await loginAdmin(page);
  await page.goto('/proveedores');
  await page.waitForTimeout(2000);
  const link = page.getByRole('link', { name: 'Ver ficha' }).first();
  await link.click({ force: true });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${DIR}/04-ficha-top.png` });
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${DIR}/05-ficha-checklist.png` });
  await page.evaluate(() => window.scrollTo(0, 1400));
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${DIR}/06-ficha-sin-clasificar.png` });
});

test('capture-alertas', async ({ page }) => {
  await loginAdmin(page);
  await page.goto('/alertas');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${DIR}/07-alertas.png`, fullPage: true });
});

test('capture-maestros', async ({ page }) => {
  await loginAdmin(page);
  await page.goto('/maestros/tipos-documento');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${DIR}/08-maestros.png`, fullPage: true });
});

test('capture-sidebar-collapsed', async ({ page }) => {
  await loginAdmin(page);
  await page.getByRole('button', { name: /toggle sidebar/i }).first().click().catch(() =>
    page.locator('[data-sidebar="trigger"]').first().click()
  );
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${DIR}/09-sidebar-collapsed.png` });
});

test('capture-notificaciones', async ({ page }) => {
  await loginAdmin(page);
  // Open notification bell
  await page.locator('button').filter({ has: page.locator('svg') }).nth(1).click().catch(() => {});
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${DIR}/10-notificaciones.png` });
});
