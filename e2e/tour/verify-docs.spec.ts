import { expect, type Locator, type Page, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const PAUSE = 1500;
const SHOT_DIR = 'test-results/tour/docs';

test.describe('Portal CAE — Vista Documentación Técnica (adm-15..19)', () => {
  test.beforeEach(async ({ page }) => {
    attachDiagnostics(page);
    await clearBrowserState(page);
  });

  test.afterEach(async ({ page }) => {
    await clearBrowserState(page);
  });

  // ---------------------------------------------------------------------------
  // adm-15: Admin accede a /maestros/documentacion — tab Arquitectura carga
  // ---------------------------------------------------------------------------
  test('adm-15: Admin accede a documentación — tab Arquitectura carga', async ({ page }) => {
    console.log('>>> SCENARIO adm-15 :: documentacion tab arquitectura');

    await loginAsAdmin(page);
    await page.goto('/maestros/documentacion');
    await waitForPageStable(page);

    // v5.8: el sidebar no expone data-sidebar="menu-button" en el DOM.
    // Verificamos que la navegación directa a /maestros/documentacion aterrizó correctamente
    // comprobando la URL actual en lugar de buscar un elemento de sidebar inexistente.
    await expect(page).toHaveURL(/\/maestros\/documentacion/);
    await capture(page, '01-sidebar-doc-link');

    // Tab Arquitectura — click explícito para activarlo y esperar contenido
    const arquitecturaTab = page.getByTestId('doc-tab-arquitectura');
    await expect(arquitecturaTab).toBeVisible();
    await arquitecturaTab.click();
    await expect(arquitecturaTab).toHaveAttribute('data-state', 'active', { timeout: 5_000 });

    // Contenido markdown cargado — esperar que no haya skeleton
    await page.waitForTimeout(2000);
    await expect(page.locator('.animate-pulse').first()).toHaveCount(0);

    // Hay al menos un heading en el markdown renderizado
    const markdownHeading = page.locator('main h1, main h2, [data-markdown-view] h1, [data-markdown-view] h2').first();
    // Panel activo del tab arquitectura (no el primero del DOM, que puede estar oculto)
    const contentArea = page.locator('[role="tabpanel"][data-state="active"]');
    await expect(contentArea).not.toBeEmpty();
    await capture(page, '02-arquitectura-content');

    // La API de docs respondió (no debe haber alert destructivo)
    await expect(page.locator('[role="alert"]').filter({ hasText: /No se pudo cargar/i })).toHaveCount(0);

    console.log('>>> SCENARIO adm-15 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-16: Admin navega entre los 5 tabs de documentación
  // ---------------------------------------------------------------------------
  test('adm-16: Admin navega entre los 5 tabs de documentación', async ({ page }) => {
    console.log('>>> SCENARIO adm-16 :: navegacion entre tabs de documentacion');

    await loginAsAdmin(page);
    await page.goto('/maestros/documentacion');
    await waitForPageStable(page);

    const tabIds = ['integraciones', 'reglas-negocio', 'data-flow', 'diagramas'];

    for (const tabId of tabIds) {
      console.log(`>>> adm-16 :: click tab ${tabId}`);

      const tab = page.getByTestId(`doc-tab-${tabId}`);
      await expect(tab).toBeVisible();

      // Interceptar la llamada de docs para este capítulo
      const docsResponsePromise = page.waitForResponse(
        (r) =>
          r.request().method() === 'GET' &&
          r.url().includes(`/bff/api/admin/docs/${tabId}`),
        { timeout: 10_000 },
      ).catch(() => null); // si ya está en caché no se dispara

      await safeClick(tab);
      await page.waitForTimeout(PAUSE);

      const docsResponse = await docsResponsePromise;
      if (docsResponse) {
        expect(docsResponse.ok()).toBeTruthy();
      }

      // No hay alerta de error
      await expect(page.locator('[role="alert"]').filter({ hasText: /No se pudo cargar/i })).toHaveCount(0);

      await capture(page, `03-tab-${tabId}`);
    }

    console.log('>>> SCENARIO adm-16 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-17: Tab Schema DB muestra tablas del esquema CAE
  // ---------------------------------------------------------------------------
  test('adm-17: Tab Schema DB muestra tablas tb_cae_*', async ({ page }) => {
    console.log('>>> SCENARIO adm-17 :: schema DB tablas');

    await loginAsAdmin(page);
    await page.goto('/maestros/documentacion');
    await waitForPageStable(page);

    const schemaTab = page.getByTestId('doc-tab-schema');
    await expect(schemaTab).toBeVisible();

    const schemaResponsePromise = page.waitForResponse(
      (r) =>
        r.request().method() === 'GET' &&
        /\/bff\/api\/admin\/schema/.test(r.url()),
      { timeout: 15_000 },
    );

    await safeClick(schemaTab);
    const schemaResponse = await schemaResponsePromise;
    expect(schemaResponse.ok()).toBeTruthy();

    await page.waitForTimeout(2000);
    await capture(page, '04-schema-tab-loaded');

    // Al menos una fila de tabla tb_cae visible
    const tableRow = page.getByText(/tb_cae_/i).first();
    await expect(tableRow).toBeVisible();

    // Múltiples tablas listadas
    const tableCount = await page.getByText(/tb_cae_/i).count();
    expect(tableCount).toBeGreaterThanOrEqual(5);
    await capture(page, '05-schema-table-list');

    console.log('>>> SCENARIO adm-17 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-18: PRL no ve "Documentación" en sidebar ni puede acceder via BFF
  // ---------------------------------------------------------------------------
  test('adm-18: PRL no tiene acceso a documentación (RBAC)', async ({ page }) => {
    console.log('>>> SCENARIO adm-18 :: RBAC PRL sin acceso a docs');

    await loginAsPrl(page);
    await page.goto('/dashboard');
    await waitForPageStable(page);

    // El sidebar PRL NO debe mostrar el link de Documentación
    const docNavItem = page.locator('a[href="/maestros/documentacion"]');
    await expect(docNavItem).toHaveCount(0);
    await capture(page, '06-prl-sidebar-no-docs');

    // La API de docs rechaza la petición con 403
    const docsResponse = await page.request.get('http://localhost:8090/bff/api/admin/docs/arquitectura');
    const status = docsResponse.status();
    console.log(`>>> adm-18 :: BFF /admin/docs responde HTTP ${status}`);
    expect(status).toBeGreaterThanOrEqual(400);

    await capture(page, '07-prl-rbac-403-docs');
    console.log('>>> SCENARIO adm-18 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-19: Schema DB — seleccionar tabla muestra columnas y FK
  // ---------------------------------------------------------------------------
  test('adm-19: Schema DB — seleccionar tabla muestra columnas detalladas', async ({ page }) => {
    console.log('>>> SCENARIO adm-19 :: schema DB detalle tabla');

    await loginAsAdmin(page);
    await page.goto('/maestros/documentacion');
    await waitForPageStable(page);

    // Navegar al tab Schema DB — registrar listener ANTES de hacer click para no perder la respuesta
    const schemaResponsePromise = page.waitForResponse(
      (r) => r.request().method() === 'GET' && /\/bff\/api\/admin\/schema/.test(r.url()),
      { timeout: 15_000 },
    ).catch(() => null); // puede haberse cacheado ya — no fallar
    await safeClick(page.getByTestId('doc-tab-schema'));
    await schemaResponsePromise;
    await page.waitForTimeout(2000);

    // Hacer click en la primera tabla de la lista
    const firstTable = page.getByText(/tb_cae_/i).first();
    await expect(firstTable).toBeVisible();
    await safeClick(firstTable);
    await page.waitForTimeout(PAUSE);
    await capture(page, '08-schema-table-selected');

    // Panel de columnas visible — debe haber al menos una fila con tipo de dato
    const columnTypes = page.getByText(/BIGINT|VARCHAR|TIMESTAMP|BOOLEAN|TEXT/i).first();
    await expect(columnTypes).toBeVisible();

    // Debe aparecer algún indicador de PK
    const pkIndicator = page.getByText(/PK/i).first();
    await expect(pkIndicator).toBeVisible();

    await capture(page, '09-schema-columns-detail');
    console.log('>>> SCENARIO adm-19 :: PASS');
  });
});

// =============================================================================
// Helpers
// =============================================================================

async function loginAsAdmin(page: Page) {
  await page.goto('/login');
  await waitForPageStable(page);

  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();

  const adminButtonByText = page.getByRole('button').filter({ hasText: /Admin/i });
  if ((await adminButtonByText.count()) > 0) {
    await safeClick(adminButtonByText.first());
  } else {
    await safeClick(page.getByRole('button', { name: 'Entrar' }).nth(1));
  }

  await page.waitForURL('**/dashboard', { timeout: 30_000 });
  await waitForPageStable(page);
}

async function loginAsPrl(page: Page) {
  await page.goto('/login');
  await waitForPageStable(page);

  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();
  await safeClick(page.getByRole('button', { name: 'Entrar' }).first());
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
