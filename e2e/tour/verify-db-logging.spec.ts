import { expect, type Page, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });
test.setTimeout(90_000);

const BFF = 'http://localhost:8090'; // cookies de auth son para 8080 (Vite proxy)
const PAUSE = 1500;
const SHOT_DIR = 'test-results/tour/db-logging';

async function loginAsAdmin(page: Page) {
  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(PAUSE);

  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible({ timeout: 10_000 });

  // El botón de Admin es el que tiene texto "Admin" en su contenedor,
  // o en su defecto el segundo botón "Entrar" (PRL es el primero)
  const adminByText = page.getByRole('button').filter({ hasText: /Admin/i });
  if (await adminByText.count() > 0) {
    await adminByText.first().click();
  } else {
    await page.getByRole('button', { name: 'Entrar' }).nth(1).click();
  }
  await page.waitForURL('**/dashboard', { timeout: 20_000 });
  await page.waitForLoadState('networkidle');
}

async function capture(page: Page, name: string) {
  await page.screenshot({ path: `${SHOT_DIR}/${name}.png`, fullPage: false });
}

test.describe('Portal CAE — DB Logging por esquema', () => {

  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await page.goto('about:blank');
    await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (_) {} });
  });

  test('demo-01: Login + proveedores + ring buffer JDBC captura interacciones CAE_OWN', async ({ page }) => {
    console.log('>>> SCENARIO demo-01 :: START');

    // 1. Login simulado como admin
    await loginAsAdmin(page);
    await capture(page, '01-dashboard');
    console.log('>>> LOGIN OK — dashboard visible');

    // 2. Proveedores (genera SELECTs en CAE_OWN.TB_CAE_PROVEEDOR)
    await page.goto('/proveedores');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(PAUSE * 2);
    await capture(page, '02-proveedores');
    await expect(page.getByRole('table')).toBeVisible({ timeout: 10_000 });
    console.log('>>> Proveedores cargados — queries JDBC generadas');

    // 3. Ficha proveedor (docs, bloqueos, historial)
    const fichaLink = page.getByRole('link', { name: 'Ver ficha' }).first();
    if (await fichaLink.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await fichaLink.click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(PAUSE * 2);
      await capture(page, '03-ficha-proveedor');
      console.log('>>> Ficha proveedor — queries adicionales CAE_OWN generadas');
    }

    // 4. Estado del sistema (health + feature flags)
    await page.goto('/maestros/estado');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(PAUSE * 2);
    await capture(page, '04-system-status');
    console.log('>>> SystemStatus page visible');

    // 5. Ring buffer — core-api directo (BFF en memoria no tiene la ruta nueva aún)
    const logsResp = await page.request.get('http://localhost:8081/api/v1/admin/logs/db?limit=30', {
      headers: { 'X-CAE-User-Id': 'dev-admin-001', 'X-CAE-Roles': 'cae-admin' },
    });
    const logsJson = await logsResp.json().catch(() => ({ error: 'parse error', status: logsResp.status() }));
    console.log('>>> Ring buffer HTTP:', logsResp.status());
    console.log('>>> Ring buffer entries (600 chars):\n', JSON.stringify(logsJson).substring(0, 600));

    // Mostrar el JSON en la página actual (pantalla visible en headed)
    await page.evaluate((data: unknown) => {
      const pre = document.createElement('pre');
      pre.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:#1e1e2e;color:#cdd6f4;font-size:11px;padding:16px;overflow:auto;z-index:9999;white-space:pre-wrap;';
      pre.textContent = '=== RING BUFFER: DB INTERACTIONS CAE_OWN ===\n\n' + JSON.stringify(data, null, 2);
      document.body.appendChild(pre);
    }, logsJson);
    await page.waitForTimeout(PAUSE * 2);
    await capture(page, '05-ring-buffer-entries');

    // Validar contenido
    const logsStr = JSON.stringify(logsJson);
    expect(logsStr).toContain('schema');

    // 6. Stats del ring buffer
    const statsResp = await page.request.get('http://localhost:8081/api/v1/admin/logs/db/stats', {
      headers: { 'X-CAE-User-Id': 'dev-admin-001', 'X-CAE-Roles': 'cae-admin' },
    });
    const statsJson = await statsResp.json().catch(() => ({}));
    console.log('>>> Ring buffer stats:', JSON.stringify(statsJson));

    await page.evaluate((data: unknown) => {
      const pre = document.querySelector('pre');
      if (pre) {
        pre.textContent = '=== RING BUFFER STATS ===\n\n' + JSON.stringify(data, null, 2);
      }
    }, statsJson);
    await page.waitForTimeout(PAUSE * 2);
    await capture(page, '06-ring-buffer-stats');
    expect(JSON.stringify(statsJson)).toContain('currentSize');

    console.log('>>> SCENARIO demo-01 :: PASS');
  });

});
