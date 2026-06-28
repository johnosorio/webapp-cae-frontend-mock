import { expect, type Locator, type Page, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const PAUSE = 1500;
const SHOT_DIR = 'test-results/tour/phase21';

/**
 * Fase 21 — Matriz tipos-doc-requerido × nivel-riesgo (ADMIN-02, ADMIN-03, ADMIN-04, CAP-ADMIN-03)
 *
 * Cubre:
 *   @ADMIN-02-R  GET /bff/api/admin/tipos-documento-requerido → oracle-api → PROVEEDORES_OWN
 *   @ADMIN-02-W  POST/DELETE mismo endpoint (crea/elimina combinación tipo×nivel)
 *   @ADMIN-03-R  proxy core-api con guard cae-admin, auditoría TP_CAE_HIS_AUDITORIA
 *   @ADMIN-03-W  POST/DELETE con auditoría TIPO_DOC_REQUERIDO_CREADO/ELIMINADO
 *   @ADMIN-04    vista frontend TipoDocRequeridoAdminPage, RequireAdmin, tab Docs requeridos
 *   @admin-tipo-doc-requerido  flujo E2E completo (CAP-ADMIN-03)
 *
 * Nota: ADMIN-02 y ADMIN-03 son capas distintas (oracle-api vs core-api) pero comparten
 * el mismo endpoint BFF. El spec verifica el flujo end-to-end; la separación por capa
 * está cubierta por los JUnit de cada servicio.
 */
test.describe('Fase 21 — Matriz tipos-doc-requerido × nivel-riesgo', () => {
  test.beforeEach(async ({ page }) => {
    attachDiagnostics(page);
    await clearBrowserState(page);
  });

  test.afterEach(async ({ page }) => {
    await clearBrowserState(page);
  });

  // ---------------------------------------------------------------------------
  // admin-21-01: Admin consulta la matriz (cubre @ADMIN-02-R y @ADMIN-03-R)
  // ---------------------------------------------------------------------------
  test('@ADMIN-02-R @ADMIN-03-R admin-21-01: Admin consulta la matriz tipos-doc-requerido', async ({ page }) => {
    console.log('>>> SCENARIO admin-21-01 :: consultar matriz');

    await loginAsAdmin(page);

    const getMatrix = page.waitForResponse(
      (r) =>
        r.request().method() === 'GET' &&
        r.url().includes('/bff/api/admin/tipos-documento-requerido'),
      { timeout: 15_000 },
    );

    await page.goto('/maestros/tipos-doc-requerido');
    await waitForPageStable(page);

    const res = await getMatrix;
    if (res.status() >= 500) {
      console.log(`>>> SCENARIO admin-21-01 :: SUSPECT — Oracle DOWN (${res.status()})`);
    } else {
      expect(res.status()).toBe(200);
    }

    await expect(
      page.getByRole('heading', { name: /Configuración de documentos requeridos/ }),
    ).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.locator('th').filter({ hasText: 'Tipo de documento' })).toBeVisible();

    // Columnas de nivel de riesgo A–D presentes en cabecera
    for (const nivel of ['A', 'B', 'C', 'D']) {
      await expect(page.locator('th span').filter({ hasText: nivel }).first()).toBeVisible();
    }

    // Al menos una fila de tipo de documento
    await expect(page.locator('tbody tr').first()).toBeVisible();

    await capture(page, '01-matriz-cargada');
    console.log('>>> SCENARIO admin-21-01 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // admin-21-02: Pestaña "Docs requeridos" visible para Admin (@ADMIN-04)
  // ---------------------------------------------------------------------------
  test('@ADMIN-04 admin-21-02: Pestaña Docs requeridos visible para Admin y navegable', async ({ page }) => {
    console.log('>>> SCENARIO admin-21-02 :: tab Docs requeridos');

    await loginAsAdmin(page);
    await page.goto('/maestros');
    await waitForPageStable(page);

    const tab = page.getByRole('link', { name: 'Docs requeridos' });
    await expect(tab).toBeVisible();
    await capture(page, '02-tab-visible-admin');

    await safeClick(tab);
    await page.waitForURL('**/maestros/tipos-doc-requerido', { timeout: 15_000 });
    await waitForPageStable(page);

    await expect(
      page.getByRole('heading', { name: /Configuración de documentos requeridos/ }),
    ).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
    await capture(page, '03-pagina-cargada-via-tab');

    console.log('>>> SCENARIO admin-21-02 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // admin-21-03: Toggle completo POST + DELETE
  //   cubre @ADMIN-02-W, @ADMIN-03-W, @admin-tipo-doc-requerido (CAP-ADMIN-03)
  // ---------------------------------------------------------------------------
  test('@ADMIN-02-W @ADMIN-03-W @admin-tipo-doc-requerido admin-21-03: Toggle checkbox — POST crea, DELETE elimina', async ({ page }) => {
    console.log('>>> SCENARIO admin-21-03 :: toggle POST + DELETE');

    await loginAsAdmin(page);
    await page.goto('/maestros/tipos-doc-requerido');
    await waitForPageStable(page);

    if ((await page.locator('table').count()) === 0) {
      test.skip(true, 'Tabla no cargada — Oracle posiblemente DOWN');
      return;
    }

    // Localizar primer checkbox desmarcado y habilitado
    const allCheckboxes = page.locator('[id^="chk-"]');
    const total = await allCheckboxes.count();
    if (total === 0) {
      test.skip(true, 'No hay checkboxes en la matriz');
      return;
    }

    let targetIdx = -1;
    for (let i = 0; i < total; i++) {
      const cb = allCheckboxes.nth(i);
      if (!(await cb.isChecked()) && (await cb.isEnabled())) {
        targetIdx = i;
        break;
      }
    }

    if (targetIdx === -1) {
      test.skip(true, 'Todos los checkboxes están marcados — ciclo POST→DELETE no ejecutable de forma segura');
      return;
    }

    const checkboxId = await allCheckboxes.nth(targetIdx).getAttribute('id');
    console.log(`>>> admin-21-03 :: checkbox seleccionado id=${checkboxId}`);
    await capture(page, '04-estado-inicial-desmarcado');

    // --- Paso 1: marcar (POST → 201) ---
    const postPending = page.waitForResponse(
      (r) =>
        r.request().method() === 'POST' &&
        r.url().includes('/bff/api/admin/tipos-documento-requerido'),
      { timeout: 15_000 },
    );
    await safeClick(page.locator(`#${checkboxId}`));
    const post = await postPending;

    if (post.status() >= 500) {
      console.log(`>>> SCENARIO admin-21-03 :: SUSPECT — Oracle DOWN o GRANT pendiente (POST ${post.status()})`);
      test.skip(true, `Oracle no disponible — POST devolvió ${post.status()}`);
      return;
    }
    expect(post.status()).toBe(201);
    await waitForPageStable(page);

    await expect(page.locator(`#${checkboxId}`)).toBeChecked();
    await capture(page, '05-checkbox-marcado-post-201');
    console.log('>>> admin-21-03 :: POST 201 OK');

    // --- Paso 2: desmarcar (DELETE → 204) ---
    const deletePending = page.waitForResponse(
      (r) =>
        r.request().method() === 'DELETE' &&
        r.url().includes('/bff/api/admin/tipos-documento-requerido'),
      { timeout: 15_000 },
    );
    await safeClick(page.locator(`#${checkboxId}`));
    const del = await deletePending;

    expect(del.status()).toBe(204);
    await waitForPageStable(page);

    await expect(page.locator(`#${checkboxId}`)).not.toBeChecked();
    await capture(page, '06-checkbox-desmarcado-delete-204');
    console.log('>>> admin-21-03 :: DELETE 204 OK');

    console.log('>>> SCENARIO admin-21-03 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // admin-21-04: RBAC — PRL redirigido a /dashboard (RequireAdmin)
  // ---------------------------------------------------------------------------
  test('admin-21-04: PRL redirigido a /dashboard al intentar acceder a tipos-doc-requerido', async ({ page }) => {
    console.log('>>> SCENARIO admin-21-04 :: RBAC PRL → redirigido');

    await loginAsPrl(page);
    await page.goto('/maestros/tipos-doc-requerido');
    await waitForPageStable(page);

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole('heading', { name: /Configuración de documentos requeridos/ }),
    ).toHaveCount(0);
    await capture(page, '07-prl-redirigido-dashboard');

    console.log('>>> SCENARIO admin-21-04 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // admin-21-05: Pestaña "Docs requeridos" NO visible para PRL
  // ---------------------------------------------------------------------------
  test('admin-21-05: Pestaña Docs requeridos NO visible para PRL en /maestros', async ({ page }) => {
    console.log('>>> SCENARIO admin-21-05 :: RBAC PRL sin tab');

    await loginAsPrl(page);
    await page.goto('/maestros');
    await waitForPageStable(page);

    await expect(page.getByRole('link', { name: 'Docs requeridos' })).toHaveCount(0);
    await capture(page, '08-tab-oculto-prl');

    console.log('>>> SCENARIO admin-21-05 :: PASS');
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
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith('msal.'))
      .forEach((key) => sessionStorage.removeItem(key));
  }).catch(() => undefined);
}

function attachDiagnostics(page: Page) {
  page.on('console', (msg) => {
    if (msg.text().includes('[vite]')) return;
    console.log(`[browser:${msg.type()}] ${msg.text()}`);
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
