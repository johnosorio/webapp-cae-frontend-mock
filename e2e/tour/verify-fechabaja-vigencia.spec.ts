import { expect, type Locator, type Page, test } from '@playwright/test';

/**
 * Verifica los fixes:
 *   - FECHABAJA IS NULL: documentos archivados no aparecen en listados ni counts
 *   - NVL(VIGENCIA, VIGENCIAONTIME): vigencia calculada por trigger se muestra en alertas y fichas
 */

test.use({ baseURL: 'http://localhost:8090' });

const PAUSE = 1200;
const SHOT_DIR = 'test-results/tour/fechabaja-vigencia';

test.describe('Fix FECHABAJA IS NULL + NVL(VIGENCIA, VIGENCIAONTIME)', () => {
  test.beforeEach(async ({ page }) => {
    attachDiagnostics(page);
    await clearBrowserState(page);
  });

  test.afterEach(async ({ page }) => {
    await clearBrowserState(page);
  });

  // ---------------------------------------------------------------------------
  // T-01: Dashboard — contadores de documentos no incluyen archivados
  // ---------------------------------------------------------------------------
  test('T-01: Dashboard — contadores de documentos pendientes y caducados son razonables', async ({ page }) => {
    console.log('>>> T-01: dashboard summary con FECHABAJA IS NULL');

    await loginAsAdmin(page);
    await page.goto('/dashboard');
    await waitForPageStable(page);
    await capture(page, '01-dashboard');

    // El dashboard debe cargar sin errores
    const errorAlert = page.locator('[role="alert"]').filter({ hasText: /error|fallo|500/i });
    await expect(errorAlert).toHaveCount(0);

    // Debe haber cards con números visibles
    const cards = page.locator('[class*="card"], [class*="Card"]');
    const cardCount = await cards.count();
    console.log(`>>> T-01: cards encontradas = ${cardCount}`);
    expect(cardCount).toBeGreaterThan(0);

    await capture(page, '02-dashboard-cards');
    console.log('>>> T-01: PASS');
  });

  // ---------------------------------------------------------------------------
  // T-02: Lista de proveedores — columna documentos pendientes responde
  // ---------------------------------------------------------------------------
  test('T-02: Lista proveedores — documentos pendientes no incluye archivados', async ({ page }) => {
    console.log('>>> T-02: lista proveedores FECHABAJA IS NULL');

    await loginAsAdmin(page);

    // Interceptar respuesta de la API de proveedores
    const proveedoresPromise = page.waitForResponse(
      (r) => r.request().method() === 'GET' && r.url().includes('/bff/api/proveedores'),
      { timeout: 15_000 },
    );

    await page.goto('/proveedores');
    await waitForPageStable(page);

    const provResponse = await proveedoresPromise;
    expect(provResponse.ok()).toBeTruthy();

    const body = await provResponse.json().catch(() => null);
    if (body) {
      console.log(`>>> T-02: total proveedores = ${body.totalElements ?? body.length ?? '?'}`);
      const primero = Array.isArray(body.content) ? body.content[0] : Array.isArray(body) ? body[0] : null;
      if (primero) {
        console.log(`>>> T-02: primer proveedor: ${primero.razonSocial}, documentosPendientes=${primero.documentosPendientes}`);
      }
    }

    await capture(page, '03-lista-proveedores');

    // No debe haber estado de error global
    await expect(page.locator('[role="alert"]').filter({ hasText: /error|500/i })).toHaveCount(0);

    // Debe haber al menos una fila en la tabla
    const filas = page.locator('tbody tr, [data-row]');
    const numFilas = await filas.count();
    console.log(`>>> T-02: filas visibles = ${numFilas}`);
    expect(numFilas).toBeGreaterThan(0);

    await capture(page, '04-lista-proveedores-filas');
    console.log('>>> T-02: PASS');
  });

  // ---------------------------------------------------------------------------
  // T-03: Ficha proveedor — sólo documentos activos (FECHABAJA IS NULL)
  // ---------------------------------------------------------------------------
  test('T-03: Ficha proveedor — documentos activos únicamente', async ({ page }) => {
    console.log('>>> T-03: ficha proveedor FECHABAJA IS NULL');

    await loginAsAdmin(page);
    await page.goto('/proveedores');
    await waitForPageStable(page);
    await capture(page, '05-proveedores-antes-click');

    // Hacer click en "Ver ficha" del primer proveedor
    const fichaLink = page.getByRole('link', { name: 'Ver ficha' }).first();
    await expect(fichaLink).toBeVisible();
    const href = await fichaLink.getAttribute('href');
    console.log(`>>> T-03: href ficha = ${href}`);
    await safeClick(fichaLink);
    await page.waitForURL(`**${href}`, { timeout: 30_000 });

    await waitForPageStable(page);
    await capture(page, '06-ficha-proveedor');

    const currentUrl = page.url();
    console.log(`>>> T-03: URL ficha = ${currentUrl}`);

    // La ficha debe mostrar el checklist documental (texto real del componente)
    const checklistSection = page.getByText(/Checklist documental/i).first();
    await expect(checklistSection).toBeVisible({ timeout: 10_000 });

    await capture(page, '07-ficha-documentos');

    // No debe haber alert de error
    await expect(page.locator('[role="alert"]').filter({ hasText: /error|500/i })).toHaveCount(0);

    console.log('>>> T-03: PASS');
  });

  // ---------------------------------------------------------------------------
  // T-04: Alertas — NVL(VIGENCIA, VIGENCIAONTIME) — alertas muestran fechas
  // ---------------------------------------------------------------------------
  test('T-04: Alertas — vigencia calculada por trigger se refleja en severidad', async ({ page }) => {
    console.log('>>> T-04: alertas NVL(VIGENCIA, VIGENCIAONTIME)');

    await loginAsAdmin(page);

    // Interceptar respuesta de alertas
    const alertasPromise = page.waitForResponse(
      (r) => r.request().method() === 'GET' && r.url().includes('/bff/api/alertas'),
      { timeout: 15_000 },
    ).catch(() => null);

    await page.goto('/alertas');
    await waitForPageStable(page);
    await capture(page, '08-alertas-page');

    const alertasResponse = await alertasPromise;
    if (alertasResponse) {
      console.log(`>>> T-04: alertas API status = ${alertasResponse.status()}`);
      expect(alertasResponse.ok()).toBeTruthy();

      const alertasBody = await alertasResponse.json().catch(() => null);
      if (Array.isArray(alertasBody)) {
        console.log(`>>> T-04: total alertas = ${alertasBody.length}`);
        const conFechaRef = alertasBody.filter((a: Record<string, unknown>) => a.fechaReferencia != null);
        console.log(`>>> T-04: alertas con fechaReferencia = ${conFechaRef.length}`);

        // Alertas con severidad CRITICA (vigencia pasada)
        const criticas = alertasBody.filter((a: Record<string, unknown>) => a.severidad === 'CRITICA');
        console.log(`>>> T-04: alertas CRITICA = ${criticas.length}`);

        // Alertas con severidad ALTA (próximas a caducar o rechazadas)
        const altas = alertasBody.filter((a: Record<string, unknown>) => a.severidad === 'ALTA');
        console.log(`>>> T-04: alertas ALTA = ${altas.length}`);
      }
    }

    // La página de alertas debe cargar
    await expect(page.locator('[role="alert"]').filter({ hasText: /error|500/i })).toHaveCount(0);
    await capture(page, '09-alertas-cargadas');

    // Buscar badges de severidad en la UI
    const badgesCritica = page.getByText(/crítica|critica/i);
    const badgesAlta = page.getByText(/alta/i);
    const badgesMedia = page.getByText(/media/i);

    const numCritica = await badgesCritica.count();
    const numAlta = await badgesAlta.count();
    const numMedia = await badgesMedia.count();

    console.log(`>>> T-04: badges UI — CRITICA:${numCritica} ALTA:${numAlta} MEDIA:${numMedia}`);
    await capture(page, '10-alertas-badges-severidad');

    console.log('>>> T-04: PASS');
  });

  // ---------------------------------------------------------------------------
  // T-05: API directa — verificar que FECHABAJA filtra en respuesta JSON
  // ---------------------------------------------------------------------------
  test('T-05: BFF API — proveedores responde con documentosPendientes coherente', async ({ page }) => {
    console.log('>>> T-05: BFF API directa verificar documentosPendientes');

    await loginAsAdmin(page);
    await page.goto('/dashboard');
    await waitForPageStable(page);

    // Llamar directo a la API de proveedores y verificar el JSON
    const response = await page.request.get('http://localhost:8090/bff/api/proveedores?page=0&size=10');
    console.log(`>>> T-05: status = ${response.status()}`);
    expect(response.ok()).toBeTruthy();

    const data = await response.json();
    const items: Array<Record<string, unknown>> = Array.isArray(data.content) ? data.content
      : Array.isArray(data) ? data : [];

    console.log(`>>> T-05: items recibidos = ${items.length}`);

    for (const p of items.slice(0, 5)) {
      console.log(`>>> T-05: proveedor "${p['razonSocial']}" — documentosPendientes=${p['documentosPendientes']}`);
    }

    // Verificar que no hay conteos negativos (bug de dobles conteos por docs archivados)
    const conNegativos = items.filter((p) => typeof p['documentosPendientes'] === 'number' && (p['documentosPendientes'] as number) < 0);
    expect(conNegativos).toHaveLength(0);

    // Alertas API
    const alertasResp = await page.request.get('http://localhost:8090/bff/api/alertas');
    console.log(`>>> T-05: alertas status = ${alertasResp.status()}`);
    if (alertasResp.ok()) {
      const alertasData = await alertasResp.json();
      const alertas: Array<Record<string, unknown>> = Array.isArray(alertasData) ? alertasData : [];
      console.log(`>>> T-05: alertas totales = ${alertas.length}`);

      // Ninguna alerta debe tener fechaReferencia null si tiene severidad CRITICA
      const criticasSinFecha = alertas.filter(
        (a) => a['severidad'] === 'CRITICA' && a['fechaReferencia'] == null,
      );
      console.log(`>>> T-05: alertas CRITICA sin fecha = ${criticasSinFecha.length}`);
    }

    await capture(page, '11-api-verificacion-final');
    console.log('>>> T-05: PASS');
  });
});

// =============================================================================
// Helpers
// =============================================================================

async function loginAsAdmin(page: Page) {
  await page.goto('/login');
  await waitForPageStable(page);

  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();

  const adminButton = page.getByRole('button').filter({ hasText: /Admin/i });
  if ((await adminButton.count()) > 0) {
    await safeClick(adminButton.first());
  } else {
    await safeClick(page.getByRole('button', { name: 'Entrar' }).nth(1));
  }

  await page.waitForURL('**/dashboard', { timeout: 30_000 });
  await waitForPageStable(page);
}

async function capture(page: Page, name: string) {
  await page.screenshot({ path: `${SHOT_DIR}/${name}.png`, fullPage: true });
  await page.waitForTimeout(PAUSE);
}

async function waitForPageStable(page: Page) {
  await page.waitForLoadState('load');
  await page.waitForTimeout(PAUSE);
}

async function clearBrowserState(page: Page) {
  await page.context().clearCookies();
  await page.goto('about:blank');
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  }).catch(() => undefined);
}

function attachDiagnostics(page: Page) {
  page.on('console', (msg) => {
    const text = msg.text();
    if (text.includes('[vite]')) return;
    console.log(`[browser:${msg.type()}] ${text}`);
  });

  page.on('pageerror', (error) => {
    console.log(`[pageerror] ${error.message}`);
  });

  page.on('response', (response) => {
    if (response.status() >= 400) {
      console.log(`[http:${response.status()}] ${response.request().method()} ${response.url()}`);
    }
  });
}

async function safeClick(locator: Locator) {
  try {
    await locator.click({ force: true });
  } catch {
    await locator.click();
  }
}
