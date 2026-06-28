import { expect, type Page, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });
test.setTimeout(90_000);

const PAUSE = 1200;
const SHOT = 'test-results/tour/admin-logs-ui';

async function loginAsAdmin(page: Page) {
  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(PAUSE);
  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible({ timeout: 10_000 });
  const adminByText = page.getByRole('button').filter({ hasText: /Admin/i });
  if (await adminByText.count() > 0) {
    await adminByText.first().click();
  } else {
    await page.getByRole('button', { name: 'Entrar' }).nth(1).click();
  }
  await page.waitForURL('**/dashboard', { timeout: 20_000 });
  await page.waitForLoadState('networkidle');
}

test.describe('AdminLogsPage — UI visual', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await page.goto('about:blank');
    await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (_) {} });
  });

  test('ui-01: Sidebar simplificado + AdminLogsPage funcional', async ({ page }) => {
    console.log('>>> SCENARIO ui-01 :: START');

    await loginAsAdmin(page);
    await page.screenshot({ path: `${SHOT}/01-dashboard-sidebar.png` });
    console.log('>>> Dashboard — captura sidebar simplificado');

    // Verificar sidebar: solo "Configuración" en Administración (no duplicación)
    await expect(page.getByRole('link', { name: 'Configuración' })).toBeVisible();
    // Bloqueos debe estar en Principal
    await expect(page.getByRole('link', { name: 'Bloqueos' })).toBeVisible();
    // NO debe haber "Tipos de documento", "Técnicos" sueltos en sidebar
    await expect(page.getByRole('link', { name: 'Tipos de documento' })).not.toBeVisible();
    await expect(page.getByRole('link', { name: 'Técnicos' })).not.toBeVisible();
    console.log('>>> Sidebar simplificado OK');

    // Navegar a Configuración → /maestros/tipos-documento
    await page.getByRole('link', { name: 'Configuración' }).click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(PAUSE);
    await page.screenshot({ path: `${SHOT}/02-maestros-tabs.png` });
    // Tab nav visible con todas las secciones
    await expect(page.getByRole('link', { name: 'Tipos de documento' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Técnicos PRL' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Logs BD' })).toBeVisible();
    console.log('>>> Tab nav Maestros OK con tab Logs BD');

    // Clic en tab Logs BD
    await page.getByRole('link', { name: 'Logs BD' }).click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(PAUSE * 2);
    await page.screenshot({ path: `${SHOT}/03-logs-bd-cargando.png` });

    // Verificar que cargó la stats bar
    await expect(page.getByText('Servicios respondiendo')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('Entradas en buffer')).toBeVisible();
    await page.screenshot({ path: `${SHOT}/04-logs-bd-stats.png` });
    console.log('>>> Stats bar visible');

    // Verificar tabla con entradas
    const tabla = page.locator('table').first();
    await expect(tabla).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: `${SHOT}/05-logs-bd-tabla.png` });
    console.log('>>> Tabla de logs JDBC visible');

    // Expandir primera fila para ver detalles
    const firstRow = tabla.locator('tbody tr').first();
    await firstRow.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${SHOT}/06-logs-bd-row-expanded.png` });
    console.log('>>> Fila expandida con traceId/userId/params');

    // Filtrar por esquema CAE_OWN — nth(1): [0]=servicio, [1]=esquema
    await page.getByRole('combobox').nth(1).click();
    await page.getByRole('option', { name: 'CAE_OWN' }).click();
    await page.waitForTimeout(PAUSE);
    await page.screenshot({ path: `${SHOT}/07-logs-bd-filtro-schema.png` });
    console.log('>>> Filtro por esquema CAE_OWN aplicado');

    console.log('>>> SCENARIO ui-01 :: PASS');
  });
});
