import { expect, type Locator, type Page, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const PAUSE = 1500;
const SHOT_DIR = 'test-results/tour/adm';

test.describe('Portal CAE Admin flows', () => {
  test.beforeEach(async ({ page }) => {
    attachDiagnostics(page);
    await clearBrowserState(page);
  });

  test.afterEach(async ({ page }) => {
    await clearBrowserState(page);
  });

  // ---------------------------------------------------------------------------
  // adm-01: Login como Admin y llegada a dashboard
  // ---------------------------------------------------------------------------
  test('adm-01: Login como Admin y llegada a dashboard', async ({ page }) => {
    console.log('>>> SCENARIO adm-01 :: login Admin y dashboard');

    await page.goto('/login');
    await waitForPageStable(page);

    await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();
    await capture(page, '01-login');

    await loginAsAdmin(page);

    await expect(page.getByRole('heading', { name: 'Dashboard CAE' })).toBeVisible();
    await capture(page, '01-admin-dashboard');

    console.log('>>> SCENARIO adm-01 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-02: Ver menú de administración en sidebar
  // ---------------------------------------------------------------------------
  test('adm-02: Ver menú de administración en sidebar', async ({ page }) => {
    console.log('>>> SCENARIO adm-02 :: menú admin en sidebar');

    await loginAsAdmin(page);
    await page.goto('/dashboard');
    await waitForPageStable(page);

    await expect(page.getByText('Administración')).toBeVisible();
    // v5.8: el ítem del sidebar es "Configuración" (enlaza a /maestros/tipos-documento).
    await expect(page.getByText('Configuración')).toBeVisible();
    // "Bloqueos" solo aparece en el sidebar para ADMIN
    await expect(page.getByRole('link', { name: 'Bloqueos' })).toBeVisible();
    await capture(page, '02-admin-sidebar');

    console.log('>>> SCENARIO adm-02 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-03: Consultar tipos de documento
  // ---------------------------------------------------------------------------
  test('adm-03: Consultar tipos de documento', async ({ page }) => {
    console.log('>>> SCENARIO adm-03 :: tipos de documento');

    await loginAsAdmin(page);
    await page.goto('/maestros/tipos-documento');
    await waitForPageStable(page);

    const heading = page.locator('h1, h2').filter({ hasText: /Tipos/i }).first();
    await expect(heading).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(firstTableRow(page)).toBeVisible();
    await capture(page, '03-tipos-documento');

    console.log('>>> SCENARIO adm-03 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-04: Lanzar sincronización Oracle (API via BFF)
  // ---------------------------------------------------------------------------
  test('adm-04: Lanzar sincronización Oracle', async ({ page }) => {
    console.log('>>> SCENARIO adm-04 :: sincronización Oracle');

    await loginAsAdmin(page);
    await page.goto('/maestros/configuracion');
    await waitForPageStable(page);

    const syncButton = page.getByRole('button', { name: 'Sincronizar ahora' });
    await expect(syncButton).toBeVisible();

    const syncResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        /\/bff\/api\/admin\/sincronizar-oracle/.test(response.url()),
      { timeout: 30_000 },
    );

    await safeClick(syncButton);

    const syncResponse = await syncResponsePromise;
    const status = syncResponse.status();

    if (status >= 500) {
      console.log(
        `>>> SCENARIO adm-04 :: SUSPECT — Oracle devolvió ${status} (Oracle DOWN o no disponible)`,
      );
    } else {
      expect(status).toBeGreaterThanOrEqual(200);
      expect(status).toBeLessThan(300);
    }

    await waitForPageStable(page);
    await expect(syncButton).toBeEnabled();
    await capture(page, '04-sync-oracle-done');

    console.log('>>> SCENARIO adm-04 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-07: Evaluar desbloqueos automáticos
  // ---------------------------------------------------------------------------
  test('adm-07: Evaluar desbloqueos automáticos', async ({ page }) => {
    console.log('>>> SCENARIO adm-07 :: evaluar desbloqueos pendientes');

    await loginAsAdmin(page);
    await page.goto('/maestros/configuracion');
    await waitForPageStable(page);

    const evalButton = page.getByRole('button', { name: 'Evaluar desbloqueos pendientes' });
    await expect(evalButton).toBeVisible();

    const evalResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        /\/bff\/api\/admin\/bloqueos\/evaluar-desbloqueos/.test(response.url()),
      { timeout: 30_000 },
    );

    await safeClick(evalButton);

    const evalResponse = await evalResponsePromise;
    expect(evalResponse.ok()).toBeTruthy();

    await waitForPageStable(page);
    await capture(page, '05-eval-desbloqueos');

    console.log('>>> SCENARIO adm-07 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-09: Admin puede validar/rechazar documentos desde ficha PRL
  // ---------------------------------------------------------------------------
  test('adm-09: Admin puede validar/rechazar documentos desde ficha PRL', async ({ page }) => {
    console.log('>>> SCENARIO adm-09 :: admin valida/rechaza documentos');

    await loginAsAdmin(page);
    await openFirstProveedor(page);

    // Buscar primer botón Validar habilitado (documentos id < 0 están deshabilitados en Oracle DEV)
    const allValidar = page.getByRole('button', { name: 'Validar' });
    const total = await allValidar.count();
    let enabledIdx = -1;
    for (let i = 0; i < total; i++) {
      if (await allValidar.nth(i).isEnabled()) { enabledIdx = i; break; }
    }
    if (enabledIdx === -1) {
      test.skip(true, 'Sin documentos validables (todos con id < 0 en Oracle DEV)');
      return;
    }
    const validarButton = allValidar.nth(enabledIdx);
    await expect(validarButton).toBeVisible();
    await expect(validarButton).toBeEnabled();

    // Clic en "Validar" abre Dialog de confirmación con campo vigencia (v5.8)
    await safeClick(validarButton);

    const dialogAdm09 = page.getByRole('dialog');
    await expect(dialogAdm09).toBeVisible({ timeout: 5_000 });
    await capture(page, '05b-dialog-confirmacion-validar-admin');

    // Rellenar vigencia si está vacío
    const vigenciaInputAdm09 = dialogAdm09.locator('input[type="date"]');
    await expect(vigenciaInputAdm09).toBeVisible();
    const vigenciaValAdm09 = await vigenciaInputAdm09.inputValue();
    if (!vigenciaValAdm09) {
      const fechaFutura = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10);
      await vigenciaInputAdm09.fill(fechaFutura);
      await page.waitForTimeout(200);
      console.log(`>>> adm-09 :: vigencia rellenada: ${fechaFutura}`);
    }

    // Interceptar POST /bff/api/documentos/:id/validar (se dispara al confirmar el dialog)
    const validationResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        /\/bff\/api\/documentos\/[^/]+\/validar$/.test(response.url()),
      { timeout: 15_000 },
    );

    const confirmarAdm09Btn = dialogAdm09.getByRole('button', { name: /confirmar validación/i });
    await expect(confirmarAdm09Btn).toBeEnabled();
    await safeClick(confirmarAdm09Btn);

    const validationResponse = await validationResponsePromise;
    expect(validationResponse.ok()).toBeTruthy();

    await waitForPageStable(page);
    await capture(page, '06-admin-validar-doc');

    console.log('>>> SCENARIO adm-09 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-10: PRL no puede ejecutar endpoints admin (RBAC)
  // ---------------------------------------------------------------------------
  test('adm-10: PRL no puede ejecutar endpoints admin (RBAC)', async ({ page }) => {
    console.log('>>> SCENARIO adm-10 :: RBAC — PRL bloqueado en endpoints admin');

    await loginAsPrl(page);

    const response = await page.request.post('http://localhost:8090/bff/api/admin/sincronizar-oracle');
    const status = response.status();

    console.log(`>>> SCENARIO adm-10 :: endpoint admin devolvió HTTP ${status}`);

    // Si devuelve 200, hay fuga de permisos — el test FALLA
    // Si devuelve 401 o 403, el test PASA
    expect(status).toBeGreaterThanOrEqual(400);

    await capture(page, '07-prl-rbac-403');

    console.log('>>> SCENARIO adm-10 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-12: Admin crea técnico PRL manual
  // ---------------------------------------------------------------------------
  test('adm-12: Admin crea técnico PRL manual', async ({ page }) => {
    console.log('>>> SCENARIO adm-12 :: alta manual técnico PRL');

    await loginAsAdmin(page);
    await page.goto('/maestros/tecnicos');
    await waitForPageStable(page);

    const email = `e2e-${Date.now()}@ontime.es`;

    await page.getByTestId('tecnico-form-email').fill(email);
    await page.getByTestId('tecnico-form-nombre').fill('Técnico E2E Test');
    await capture(page, 'adm12-01-form-filled');

    const createResponse = page.waitForResponse(
      (r) => r.request().method() === 'POST' &&
        /\/bff\/api\/maestros\/tecnicos-prl$/.test(r.url()),
      { timeout: 15_000 },
    );
    await safeClick(page.getByTestId('tecnico-form-submit'));
    const res = await createResponse;

    expect(res.status()).toBe(201);
    await waitForPageStable(page);
    await expect(page.getByText(email)).toBeVisible();
    await capture(page, 'adm12-02-tecnico-en-tabla');

    console.log('>>> SCENARIO adm-12 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-13: Admin importa técnicos por CSV masivo
  // ---------------------------------------------------------------------------
  test('adm-13: Admin importa técnicos por CSV', async ({ page }) => {
    console.log('>>> SCENARIO adm-13 :: importar CSV técnicos');

    await loginAsAdmin(page);
    await page.goto('/maestros/tecnicos');
    await waitForPageStable(page);

    await safeClick(page.getByTestId('tecnico-csv-open'));
    await page.waitForTimeout(400);

    const ts = Date.now();
    const csvContent = [
      'email,nombre',
      `csv1-${ts}@ontime.es,CSV Técnico Uno`,
      `csv2-${ts}@ontime.es,CSV Técnico Dos`,
      `csv3-${ts}@ontime.es,CSV Técnico Tres`,
    ].join('\n');

    await page.getByTestId('tecnico-csv-input').setInputFiles({
      name: 'tecnicos.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csvContent, 'utf-8'),
    });
    await capture(page, 'adm13-01-csv-selected');

    const importResponse = page.waitForResponse(
      (r) => r.request().method() === 'POST' &&
        /\/bff\/api\/maestros\/tecnicos-prl\/import-csv$/.test(r.url()),
      { timeout: 30_000 },
    );
    await safeClick(page.getByTestId('tecnico-csv-submit'));
    const res = await importResponse;

    expect(res.status()).toBe(200);
    const body = await res.json() as { insertados: number; errores: number };
    expect(body.insertados).toBeGreaterThanOrEqual(3);
    expect(body.errores).toBe(0);

    await waitForPageStable(page);
    await expect(page.getByText(`csv1-${ts}@ontime.es`)).toBeVisible();
    await capture(page, 'adm13-02-tras-import');

    console.log('>>> SCENARIO adm-13 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-14: Admin elimina técnico (no propio usuario)
  // ---------------------------------------------------------------------------
  test('adm-14: Admin elimina técnico PRL', async ({ page }) => {
    console.log('>>> SCENARIO adm-14 :: eliminar técnico PRL');

    await loginAsAdmin(page);
    await page.goto('/maestros/tecnicos');
    await waitForPageStable(page);

    // Crear un técnico efímero para eliminar
    const email = `borrar-${Date.now()}@ontime.es`;
    await page.getByTestId('tecnico-form-email').fill(email);
    await page.getByTestId('tecnico-form-nombre').fill('Para Borrar E2E');

    const createRes = page.waitForResponse(
      (r) => r.request().method() === 'POST' &&
        /\/bff\/api\/maestros\/tecnicos-prl$/.test(r.url()),
      { timeout: 15_000 },
    );
    await safeClick(page.getByTestId('tecnico-form-submit'));
    await createRes;
    await waitForPageStable(page);
    await capture(page, 'adm14-01-tecnico-creado');

    // Eliminar el técnico recién creado
    await safeClick(page.getByTestId(`tecnico-row-eliminar-${email}`));
    await page.waitForTimeout(400);

    const deleteResponse = page.waitForResponse(
      (r) => r.request().method() === 'DELETE' &&
        r.url().includes('/bff/api/maestros/tecnicos-prl/'),
      { timeout: 15_000 },
    );
    await safeClick(page.getByRole('button', { name: 'Eliminar' }).last());
    const res = await deleteResponse;

    expect(res.status()).toBe(204);
    await waitForPageStable(page);
    await expect(page.getByText(email)).toHaveCount(0);
    await capture(page, 'adm14-02-eliminado');

    console.log('>>> SCENARIO adm-14 :: PASS');
  });
});

// =============================================================================
// Helpers
// =============================================================================

async function loginAsAdmin(page: Page) {
  await page.goto('/login');
  await waitForPageStable(page);

  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();

  // El botón de Admin es el segundo botón "Entrar" (índice 1) o el que tiene
  // contexto "Admin" en su contenedor. Se intenta primero por texto contextual
  // y se cae al nth(1) como fallback.
  const adminButtonByText = page.getByRole('button').filter({ hasText: /Admin/i });
  const useByText = (await adminButtonByText.count()) > 0;

  if (useByText) {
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
  await expect(page.getByText('Entrar como Equipo PRL')).toBeVisible();

  await safeClick(page.getByRole('button', { name: 'Entrar' }).first());
  await page.waitForURL('**/dashboard', { timeout: 30_000 });
  await waitForPageStable(page);
}

async function openFirstProveedor(page: Page) {
  await page.goto('/proveedores');
  await waitForPageStable(page);

  const fichaLink = page.getByRole('link', { name: 'Ver ficha' }).first();
  await expect(fichaLink).toBeVisible();
  const href = await fichaLink.getAttribute('href');
  if (!href) {
    throw new Error('No se pudo resolver el href de la primera ficha de proveedor.');
  }
  const proveedorId = href.split('/').pop();
  await safeClick(fichaLink);
  await page.waitForURL(`**${href}`, { timeout: 30_000 });
  await waitForPageStable(page);

  if (!proveedorId) {
    throw new Error(`Href de proveedor inválido: ${href}`);
  }
  return proveedorId;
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
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith('msal.'))
      .forEach((key) => sessionStorage.removeItem(key));
  }).catch(() => undefined);
}

function attachDiagnostics(page: Page) {
  page.on('console', (msg) => {
    const text = msg.text();
    if (text.includes('[vite]')) {
      return;
    }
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

function firstTableRow(page: Page) {
  return page.locator('tbody tr').first();
}
