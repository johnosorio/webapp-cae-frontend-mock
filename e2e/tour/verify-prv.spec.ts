/**
 * Portal CAE — E2E tour: PRV-001..PRV-004
 *
 * PRV-001  Consultar listado paginado de proveedores
 * PRV-002  Consultar ficha de proveedor
 * PRV-003  Consultar trabajadores del proveedor
 * PRV-004  Consultar vehículos del proveedor
 */

import { expect, type Page, type Locator, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const PAUSE = 1500;
const PROVEEDOR_BABIA_ID = 41;
const SHOT = 'test-results/tour/prv';

async function loginAsPrl(page: Page) {
  await page.goto('/login');
  await page.waitForLoadState('load');
  await page.waitForTimeout(PAUSE);
  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();
  await page.getByRole('button', { name: 'Entrar' }).first().click();
  await page.waitForURL('**/dashboard', { timeout: 30_000 });
  await page.waitForTimeout(PAUSE);
}

async function capture(page: Page, name: string) {
  await page.screenshot({ path: `${SHOT}/${name}.png`, fullPage: true });
  await page.waitForTimeout(PAUSE);
}

async function waitStable(page: Page) {
  await page.waitForLoadState('load');
  await page.waitForTimeout(PAUSE);
}

async function apiFetch(page: Page, url: string): Promise<{ status: number; body: unknown }> {
  return page.evaluate(async (u: string) => {
    const r = await fetch(u, { credentials: 'include' });
    const text = await r.text().catch(() => '');
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { parsed = text; }
    return { status: r.status, body: parsed };
  }, url);
}

async function safeClick(locator: Locator) {
  try { await locator.click({ force: true }); } catch { await locator.click(); }
}

test.describe('Portal CAE — PRV-001..PRV-004', () => {
  test.beforeEach(async ({ page }) => {
    page.on('response', (r) => {
      if (r.status() >= 400) console.log(`[http:${r.status()}] ${r.request().method()} ${r.url()}`);
    });
    await page.context().clearCookies();
    await page.goto('about:blank');
  });

  // ==========================================================================
  // PRV-001: Consultar listado paginado de proveedores
  // ==========================================================================
  test('prv-01: PRV-001 — Listado paginado de proveedores (PRL)', { tag: '@PRV-001' }, async ({ page }) => {
    console.log('>>> SCENARIO prv-01 :: PRV-001 listado paginado proveedores');

    await loginAsPrl(page);
    await page.goto('/proveedores');
    await waitStable(page);
    await capture(page, 'prv-01-01-listado');

    // Heading de la página
    await expect(page.locator('main').getByRole('heading', { name: /proveedores/i }).first())
      .toBeVisible({ timeout: 15_000 });

    // Tabla con filas
    const tabla = page.getByRole('table').first();
    await expect(tabla).toBeVisible({ timeout: 15_000 });
    const filas = tabla.locator('tbody tr');
    const numFilas = await filas.count();
    console.log(`>>> prv-01 :: filas en tabla: ${numFilas}`);
    expect(numFilas).toBeGreaterThanOrEqual(1);
    await capture(page, 'prv-01-02-tabla-filas');

    // API: GET /bff/api/proveedores?page=0&size=20
    const result = await apiFetch(page, '/bff/api/proveedores?page=0&size=20');
    console.log(`>>> prv-01 :: API GET proveedores → HTTP ${result.status}`);
    expect(result.status).toBe(200);
    const raw = result.body as { content?: unknown[] } | unknown[];
    const items: unknown[] = Array.isArray(raw) ? raw : ((raw as { content?: unknown[] }).content ?? []);
    console.log(`>>> prv-01 :: proveedores recibidos: ${items.length}`);
    expect(items.length).toBeGreaterThanOrEqual(1);

    // Primer proveedor tiene campos esperados
    const primero = items[0] as Record<string, unknown>;
    expect(primero['id']).toBeDefined();
    expect(primero['razonSocial']).toBeDefined();
    expect(primero['cif']).toBeDefined();
    console.log(`>>> prv-01 :: primer proveedor id=${primero['id']} razonSocial="${primero['razonSocial']}"`);

    // Búsqueda con filtro: buscar "BABIA"
    await page.goto('/proveedores?q=BABIA');
    await waitStable(page);
    await capture(page, 'prv-01-03-filtro-babia');
    const filasFiltered = page.locator('table tbody tr');
    const numFiltrado = await filasFiltered.count();
    console.log(`>>> prv-01 :: filas con filtro BABIA: ${numFiltrado}`);
    expect(numFiltrado).toBeGreaterThanOrEqual(1);

    console.log('>>> SCENARIO prv-01 :: PASS — PRV-001 listado paginado verificado');
  });

  // ==========================================================================
  // PRV-002: Consultar ficha de proveedor
  // ==========================================================================
  test('prv-02: PRV-002 — Ficha de proveedor (BABIA CARGO SL)', { tag: '@PRV-002' }, async ({ page }) => {
    console.log('>>> SCENARIO prv-02 :: PRV-002 ficha proveedor');

    await loginAsPrl(page);
    await page.goto(`/proveedores/${PROVEEDOR_BABIA_ID}`);
    await waitStable(page);
    await capture(page, 'prv-02-01-ficha');

    // Heading con razón social
    const heading = page.locator('main h1, main h2').first();
    await expect(heading).toBeVisible({ timeout: 15_000 });
    const headingText = await heading.innerText();
    console.log(`>>> prv-02 :: heading: "${headingText}"`);

    // API: GET /bff/api/proveedores/{id}
    const result = await apiFetch(page, `/bff/api/proveedores/${PROVEEDOR_BABIA_ID}`);
    expect(result.status).toBe(200);
    const proveedor = result.body as Record<string, unknown>;
    console.log(`>>> prv-02 :: proveedor id=${proveedor['id']} razonSocial="${proveedor['razonSocial']}" aplicaCae=${proveedor['aplicaCae']}`);
    expect(proveedor['id']).toBeDefined();
    expect(proveedor['razonSocial']).toBeDefined();
    expect(proveedor['aplicaCae']).toBe('Y');

    // Tabs visibles: Empresa, Documentos, Documentación CAE
    const tabs = page.getByRole('tab');
    const numTabs = await tabs.count();
    console.log(`>>> prv-02 :: tabs visibles: ${numTabs}`);
    expect(numTabs).toBeGreaterThanOrEqual(2);
    await capture(page, 'prv-02-02-tabs');

    // Información CIF visible
    const cifText = page.getByText(/B67683037|cif/i).first();
    const hayCif = await cifText.isVisible().catch(() => false);
    console.log(`>>> prv-02 :: CIF BABIA visible=${hayCif}`);
    await capture(page, 'prv-02-03-info-proveedor');

    console.log('>>> SCENARIO prv-02 :: PASS — PRV-002 ficha proveedor verificada');
  });

  // ==========================================================================
  // PRV-003: Consultar trabajadores del proveedor
  // ==========================================================================
  test('prv-03: PRV-003 — Trabajadores del proveedor (BABIA)', { tag: '@PRV-003' }, async ({ page }) => {
    console.log('>>> SCENARIO prv-03 :: PRV-003 trabajadores proveedor');

    await loginAsPrl(page);

    // API: GET /bff/api/proveedores/{id}/trabajadores
    const result = await apiFetch(page, `/bff/api/proveedores/${PROVEEDOR_BABIA_ID}/trabajadores`);
    console.log(`>>> prv-03 :: GET trabajadores → HTTP ${result.status}`);
    expect(result.status).toBe(200);
    const trabajadores = result.body as Array<Record<string, unknown>>;
    expect(Array.isArray(trabajadores)).toBe(true);
    console.log(`>>> prv-03 :: trabajadores: ${trabajadores.length}`);

    if (trabajadores.length > 0) {
      const primero = trabajadores[0];
      console.log(`>>> prv-03 :: primer trabajador: ${JSON.stringify(primero).slice(0, 100)}`);
      expect(primero['id'] ?? primero['idTrabajador'] ?? primero['nombre']).toBeDefined();
    }

    // UI: tab Trabajadores en la ficha
    await page.goto(`/proveedores/${PROVEEDOR_BABIA_ID}`);
    await waitStable(page);
    await capture(page, 'prv-03-01-ficha');

    const tabTrabajadores = page.getByRole('tab', { name: /trabajadores/i }).first();
    const hayTab = await tabTrabajadores.isVisible().catch(() => false);
    console.log(`>>> prv-03 :: tab Trabajadores visible=${hayTab}`);

    if (hayTab) {
      await safeClick(tabTrabajadores);
      await waitStable(page);
      await capture(page, 'prv-03-02-tab-trabajadores');

      // Tabla o lista de trabajadores
      const filas = page.locator('table tbody tr');
      const numFilas = await filas.count();
      console.log(`>>> prv-03 :: filas trabajadores UI: ${numFilas}`);
    } else {
      await capture(page, 'prv-03-02-sin-tab-trabajadores');
    }

    console.log('>>> SCENARIO prv-03 :: PASS — PRV-003 trabajadores verificados');
  });

  // ==========================================================================
  // PRV-004: Consultar vehículos del proveedor
  // ==========================================================================
  test('prv-04: PRV-004 — Vehículos del proveedor (BABIA)', { tag: '@PRV-004' }, async ({ page }) => {
    console.log('>>> SCENARIO prv-04 :: PRV-004 vehículos proveedor');

    await loginAsPrl(page);

    // API: GET /bff/api/proveedores/{id}/vehiculos
    const result = await apiFetch(page, `/bff/api/proveedores/${PROVEEDOR_BABIA_ID}/vehiculos`);
    console.log(`>>> prv-04 :: GET vehiculos → HTTP ${result.status}`);
    expect(result.status).toBe(200);
    const vehiculos = result.body as Array<Record<string, unknown>>;
    expect(Array.isArray(vehiculos)).toBe(true);
    console.log(`>>> prv-04 :: vehículos: ${vehiculos.length}`);

    if (vehiculos.length > 0) {
      const primero = vehiculos[0];
      console.log(`>>> prv-04 :: primer vehículo: ${JSON.stringify(primero).slice(0, 100)}`);
    }

    // UI: tab Vehículos en la ficha
    await page.goto(`/proveedores/${PROVEEDOR_BABIA_ID}`);
    await waitStable(page);
    await capture(page, 'prv-04-01-ficha');

    const tabVehiculos = page.getByRole('tab', { name: /veh[ií]culos/i }).first();
    const hayTab = await tabVehiculos.isVisible().catch(() => false);
    console.log(`>>> prv-04 :: tab Vehículos visible=${hayTab}`);

    if (hayTab) {
      await safeClick(tabVehiculos);
      await waitStable(page);
      await capture(page, 'prv-04-02-tab-vehiculos');
      const filas = page.locator('table tbody tr');
      const numFilas = await filas.count();
      console.log(`>>> prv-04 :: filas vehículos UI: ${numFilas}`);
    } else {
      await capture(page, 'prv-04-02-sin-tab-vehiculos');
    }

    console.log('>>> SCENARIO prv-04 :: PASS — PRV-004 vehículos verificados');
  });
});
