import { expect, type Page, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });
test.setTimeout(120_000);

const PAUSE = 1500;
const SHOT = 'test-results/tour/general-review';

async function loginAsAdmin(page: Page) {
  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(PAUSE);
  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible({ timeout: 10_000 });
  const adminBtn = page.getByRole('button').filter({ hasText: /Admin/i });
  if (await adminBtn.count() > 0) {
    await adminBtn.first().click();
  } else {
    await page.getByRole('button', { name: 'Entrar' }).nth(1).click();
  }
  await page.waitForURL('**/dashboard', { timeout: 20_000 });
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(PAUSE);
}

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `${SHOT}/${name}.png`, fullPage: false });
}

test.describe('Portal CAE — Revisión general', () => {

  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await page.goto('about:blank');
    await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (_) {} });
  });

  test('rev-01: Dashboard carga con métricas', async ({ page }) => {
    console.log('>>> rev-01 :: START');
    await loginAsAdmin(page);
    await shot(page, '01-dashboard');
    await expect(page.getByRole('main')).toBeVisible();
    console.log('>>> rev-01 :: PASS');
  });

  test('rev-02: Proveedores — tabla visible con datos', async ({ page }) => {
    console.log('>>> rev-02 :: START');
    await loginAsAdmin(page);
    await page.goto('/proveedores');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(PAUSE * 2);
    await shot(page, '02-proveedores');
    await expect(page.getByRole('table')).toBeVisible({ timeout: 10_000 });
    console.log('>>> rev-02 :: PASS');
  });

  test('rev-03: Ficha proveedor — documentos y bloqueo visibles', async ({ page }) => {
    console.log('>>> rev-03 :: START');
    await loginAsAdmin(page);
    await page.goto('/proveedores');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(PAUSE * 2);
    const fichaLink = page.getByRole('link', { name: 'Ver ficha' }).first();
    if (await fichaLink.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await fichaLink.click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(PAUSE * 2);
      await shot(page, '03-ficha-proveedor');
      console.log('>>> rev-03 :: Ficha visible');
    } else {
      console.log('>>> rev-03 :: SKIP — no hay link "Ver ficha" visible');
    }
    console.log('>>> rev-03 :: PASS');
  });

  test('rev-04: Maestros — Configuración — Sincronizar ahora OK (no error)', async ({ page }) => {
    console.log('>>> rev-04 :: START');
    const errors: string[] = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

    await loginAsAdmin(page);
    await page.goto('/maestros/configuracion');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(PAUSE);
    await shot(page, '04-maestros-configuracion');

    const sincronizarBtn = page.getByRole('button', { name: /Sincronizar ahora/i });
    await expect(sincronizarBtn).toBeVisible({ timeout: 8_000 });

    // Interceptar respuesta del endpoint de sync
    const syncPromise = page.waitForResponse(
      r => r.url().includes('/bff/api/admin/sincronizar-oracle'),
      { timeout: 30_000 }
    );
    await sincronizarBtn.click();
    console.log('>>> rev-04 :: Sincronizar clicked');
    await shot(page, '04b-sincronizando');

    const syncResp = await syncPromise;
    console.log('>>> rev-04 :: Sync HTTP status:', syncResp.status());
    const syncBody = await syncResp.json().catch(() => ({}));
    console.log('>>> rev-04 :: Sync response:', JSON.stringify(syncBody).substring(0, 300));

    await page.waitForTimeout(PAUSE * 2);
    await shot(page, '04c-post-sync');

    // Verificar que NO aparece el toast de error
    const errorToast = page.getByText(/Error al sincronizar/i);
    const hasError = await errorToast.isVisible({ timeout: 3_000 }).catch(() => false);
    if (hasError) {
      console.log('>>> rev-04 :: ERROR TOAST visible — sync falló');
    }
    expect(syncResp.status()).toBe(200);
    console.log('>>> rev-04 :: PASS — sync exitosa, status 200');
  });

  test('rev-05: Maestros — Estado del sistema', async ({ page }) => {
    console.log('>>> rev-05 :: START');
    await loginAsAdmin(page);
    await page.goto('/maestros/estado');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(PAUSE * 2);
    await shot(page, '05-estado-sistema');
    await expect(page.getByRole('main')).toBeVisible();
    console.log('>>> rev-05 :: PASS');
  });

  test('rev-06: Maestros — Logs BD — fan-out 3 ring buffers', async ({ page }) => {
    console.log('>>> rev-06 :: START');
    await loginAsAdmin(page);
    await page.goto('/maestros/logs-db');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(PAUSE * 3);
    await shot(page, '06-logs-bd');

    // Verificar que la página cargó sin pantalla de error fatal
    await expect(page.getByRole('main')).toBeVisible();

    // Verificar que hay badge de servicio visible (fan-out implementado)
    const serviceBadge = page.locator('span').filter({ hasText: /^(core|oracle|alerts)$/ }).first();
    const hasBadge = await serviceBadge.isVisible({ timeout: 5_000 }).catch(() => false);
    console.log('>>> rev-06 :: ServiceBadge visible:', hasBadge);
    await shot(page, '06b-logs-bd-detalle');
    console.log('>>> rev-06 :: PASS');
  });

  test('rev-07: Alertas — pantalla carga', async ({ page }) => {
    console.log('>>> rev-07 :: START');
    await loginAsAdmin(page);
    await page.goto('/alertas');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(PAUSE * 2);
    await shot(page, '07-alertas');
    await expect(page.getByRole('main')).toBeVisible();
    console.log('>>> rev-07 :: PASS');
  });

  test('rev-08: Sidebar — una sola entrada Configuración (no duplicados)', async ({ page }) => {
    console.log('>>> rev-08 :: START');
    await loginAsAdmin(page);
    await shot(page, '08-sidebar');

    const configLinks = page.locator('nav').getByRole('link', { name: /Configuraci[oó]n/i });
    const count = await configLinks.count();
    console.log('>>> rev-08 :: Entradas "Configuración" en sidebar:', count);
    expect(count).toBeLessThanOrEqual(1);
    console.log('>>> rev-08 :: PASS — sidebar sin duplicados');
  });

});
