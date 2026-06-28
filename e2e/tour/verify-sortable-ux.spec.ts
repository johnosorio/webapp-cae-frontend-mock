import { expect, type Page, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const PAUSE = 1500;
const SHOT_DIR = 'test-results/tour/sortable-ux';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function loginAsPrl(page: Page) {
  await page.goto('/login');
  await page.waitForTimeout(1000);
  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();

  // first() / nth(0) — primer botón "Entrar" corresponde a PRL
  await page.getByRole('button', { name: 'Entrar' }).nth(0).click();
  await page.waitForURL('**/dashboard', { timeout: 30_000 });
  await page.waitForTimeout(1000);
}

async function loginAsAdmin(page: Page) {
  await page.goto('/login');
  await page.waitForTimeout(1000);
  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();

  // nth(1) — segundo botón "Entrar" corresponde a Admin
  await page.getByRole('button', { name: 'Entrar' }).nth(1).click();
  await page.waitForURL('**/dashboard', { timeout: 30_000 });
  await page.waitForTimeout(1000);
}

async function waitForPageStable(page: Page) {
  // Pequeña pausa para animaciones / hydratación inicial
  await page.waitForTimeout(PAUSE);
  // No bloquear el test si algún recurso menor se queda colgando.
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
}

async function clearBrowserState(page: Page) {
  await page.context().clearCookies();
}

function attachDiagnostics(page: Page) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error(`[browser:error] ${msg.text()}`);
    }
  });
  page.on('pageerror', (err) => {
    console.error(`[pageerror] ${err.message}`);
  });
  page.on('response', (resp) => {
    if (resp.status() >= 400) {
      console.warn(`[HTTP ${resp.status()}] ${resp.request().method()} ${resp.url()}`);
    }
  });
}

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `${SHOT_DIR}/${name}.png`, fullPage: false });
}

/**
 * Devuelve el atributo `aria-sort` de un `<th>` para SortableHead.
 * Valores posibles: 'none' | 'ascending' | 'descending' | null.
 */
async function getAriaSort(th: ReturnType<Page['locator']>): Promise<string | null> {
  return th.getAttribute('aria-sort');
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

test.describe('Portal CAE — Sortable tables + UX v5.8', () => {
  test.beforeEach(async ({ page }) => {
    attachDiagnostics(page);
    await clearBrowserState(page);
  });

  // -------------------------------------------------------------------------
  // PRL-20: Columnas ordenables — tabla Proveedores
  // -------------------------------------------------------------------------
  test('prl-20: Columnas ordenables — tabla Proveedores', async ({ page }) => {
    console.log('>>> SCENARIO prl-20 :: inicio columnas ordenables proveedores');

    await loginAsPrl(page);

    await page.goto('/proveedores');
    await waitForPageStable(page);

    // Pre-condición: la tabla debe tener filas para poder validar el sort.
    const rows = page.locator('tbody tr');
    const rowCount = await rows.count();
    if (rowCount === 0) {
      console.log('>>> SCENARIO prl-20 :: SKIP — tabla sin filas');
      test.skip(true, 'No hay filas de proveedores para validar ordenación');
      return;
    }

    await shot(page, 'prl-20-01-tabla-inicial');
    await page.waitForTimeout(PAUSE);

    // Cabecera "Proveedor" — SortableHead con cursor-pointer
    const proveedorHead = page.locator('thead th', { hasText: /^Proveedor$/i }).first();
    await expect(proveedorHead).toBeVisible();

    // Primer click — activa orden ascendente (o descendente, depende del estado inicial)
    await proveedorHead.click();
    await page.waitForTimeout(500);

    const sortAfterFirst = await getAriaSort(proveedorHead);
    console.log(`>>> SCENARIO prl-20 :: aria-sort tras click 1 = ${sortAfterFirst}`);
    expect(['ascending', 'descending']).toContain(sortAfterFirst);

    await shot(page, 'prl-20-02-tras-primer-click');
    await page.waitForTimeout(PAUSE);

    // Segundo click — debería invertir la dirección
    await proveedorHead.click();
    await page.waitForTimeout(500);

    const sortAfterSecond = await getAriaSort(proveedorHead);
    console.log(`>>> SCENARIO prl-20 :: aria-sort tras click 2 = ${sortAfterSecond}`);
    expect(['ascending', 'descending']).toContain(sortAfterSecond);
    // Debe haber cambiado respecto al primer click.
    expect(sortAfterSecond).not.toBe(sortAfterFirst);

    await shot(page, 'prl-20-03-tras-segundo-click');

    console.log('>>> SCENARIO prl-20 :: PASS');
  });

  // -------------------------------------------------------------------------
  // PRL-21: Filtro por tipo de alerta en Alertas
  // -------------------------------------------------------------------------
  test('prl-21: Filtro por tipo de alerta en Alertas', async ({ page }) => {
    console.log('>>> SCENARIO prl-21 :: inicio filtro tipo alertas');

    await loginAsPrl(page);

    await page.goto('/alertas');
    await waitForPageStable(page);

    await shot(page, 'prl-21-01-alertas-inicial');
    await page.waitForTimeout(PAUSE);

    // Buscamos el SelectTrigger asociado al filtro de tipo. El componente shadcn
    // Select renderiza un button con role="combobox". Filtramos por el que lista
    // el tipo de alerta (debe ofrecer opciones como CADUCADO, FALTANTE...).
    const tipoSelect = page
      .getByRole('combobox')
      .filter({ hasText: /tipo|todos|caducado|pendiente/i })
      .first();

    const hasTipoSelect = (await tipoSelect.count()) > 0;
    if (!hasTipoSelect) {
      console.log('>>> SCENARIO prl-21 :: SKIP — no se encontró Select de tipo');
      test.skip(true, 'Select de tipo de alerta no presente');
      return;
    }

    await expect(tipoSelect).toBeVisible();
    await tipoSelect.click();
    await page.waitForTimeout(500);

    // Las opciones usan los códigos reales del backend (CaeOracleReadService).
    const caducadoOption = page.getByRole('option', { name: /Caducado/i }).first();
    const hasCaducado = (await caducadoOption.count()) > 0;
    if (!hasCaducado) {
      await page.keyboard.press('Escape').catch(() => {});
      console.log('>>> SCENARIO prl-21 :: SKIP — opción Caducado no disponible');
      test.skip(true, 'Opción Caducado no disponible en el Select');
      return;
    }

    await caducadoOption.click();
    await page.waitForTimeout(500);

    // No debe aparecer un alert de error tras aplicar el filtro.
    const errorAlert = page.locator('[role="alert"]').filter({ hasText: /error|fall(o|ó)/i });
    expect(await errorAlert.count()).toBe(0);

    // El trigger debe reflejar la etiqueta "Caducado" tras seleccionar.
    await expect(tipoSelect).toContainText(/Caducado/i);

    await shot(page, 'prl-21-02-tras-filtro-caducado');

    console.log('>>> SCENARIO prl-21 :: PASS');
  });

  // -------------------------------------------------------------------------
  // PRL-22: FALTANTE collapse toggle en Alertas
  // -------------------------------------------------------------------------
  test('prl-22: FALTANTE collapse toggle en Alertas', async ({ page }) => {
    console.log('>>> SCENARIO prl-22 :: inicio toggle FALTANTE');

    await loginAsPrl(page);

    await page.goto('/alertas');
    await waitForPageStable(page);

    // Botón de toggle dentro de una fila tipo "N documentos faltantes — mostrar".
    const toggleButton = page
      .getByRole('button')
      .filter({ hasText: /faltantes\s*[—-]\s*mostrar/i })
      .first();

    const hasToggle = (await toggleButton.count()) > 0;
    if (!hasToggle) {
      console.log('>>> SCENARIO prl-22 :: SKIP — no hay alertas FALTANTE en dataset');
      test.skip(true, 'No hay fila colapsable de FALTANTE en la tabla');
      return;
    }

    await expect(toggleButton).toBeVisible();
    await shot(page, 'prl-22-01-toggle-mostrar');
    await page.waitForTimeout(PAUSE);

    // Click 1 — pasa a "ocultar"
    await toggleButton.click();
    await page.waitForTimeout(500);

    const hideButton = page
      .getByRole('button')
      .filter({ hasText: /faltantes\s*[—-]\s*ocultar/i })
      .first();
    await expect(hideButton).toBeVisible();
    await shot(page, 'prl-22-02-toggle-ocultar');
    await page.waitForTimeout(PAUSE);

    // Click 2 — vuelve a "mostrar"
    await hideButton.click();
    await page.waitForTimeout(500);

    const showButtonAgain = page
      .getByRole('button')
      .filter({ hasText: /faltantes\s*[—-]\s*mostrar/i })
      .first();
    await expect(showButtonAgain).toBeVisible();
    await shot(page, 'prl-22-03-toggle-mostrar-otra-vez');

    console.log('>>> SCENARIO prl-22 :: PASS');
  });

  // -------------------------------------------------------------------------
  // PRL-23: URL persistence de búsqueda en Proveedores
  // -------------------------------------------------------------------------
  test('prl-23: URL persistence de búsqueda en Proveedores', async ({ page }) => {
    console.log('>>> SCENARIO prl-23 :: inicio URL persistence búsqueda');

    await loginAsPrl(page);

    await page.goto('/proveedores');
    await waitForPageStable(page);

    const searchInput = page.getByPlaceholder(/Razón social o CIF/i).first();
    await expect(searchInput).toBeVisible();

    await searchInput.fill('test');
    await page.waitForTimeout(500);

    // La URL debe reflejar el query param tras teclear.
    await expect(page).toHaveURL(/[?&]q=test\b/);
    await shot(page, 'prl-23-01-url-con-q');
    await page.waitForTimeout(PAUSE);

    // Restaurar estado: navegar directamente a la URL con q=test debe rehidratar el input.
    await page.goto('/proveedores?q=test');
    await waitForPageStable(page);

    const restoredInput = page.getByPlaceholder(/Razón social o CIF/i).first();
    await expect(restoredInput).toHaveValue('test');
    await shot(page, 'prl-23-02-input-rehidratado');

    console.log('>>> SCENARIO prl-23 :: PASS');
  });

  // -------------------------------------------------------------------------
  // PRL-24: CSV export button en Proveedores
  // -------------------------------------------------------------------------
  test('prl-24: CSV export button en Proveedores', async ({ page }) => {
    console.log('>>> SCENARIO prl-24 :: inicio export CSV proveedores');

    await loginAsPrl(page);

    await page.goto('/proveedores');
    await waitForPageStable(page);

    const rowCount = await page.locator('tbody tr').count();
    if (rowCount === 0) {
      console.log('>>> SCENARIO prl-24 :: SKIP — sin datos, botón oculto');
      test.skip(true, 'Botón "Exportar CSV" se oculta cuando no hay filas');
      return;
    }

    const exportButton = page.getByRole('button', { name: /Exportar CSV/i }).first();
    await expect(exportButton).toBeVisible();
    await shot(page, 'prl-24-01-boton-exportar');
    await page.waitForTimeout(PAUSE);

    // El listener del download debe registrarse ANTES del click para no perderlo.
    const downloadPromise = page.waitForEvent('download', { timeout: 5_000 });
    await exportButton.click();

    const download = await downloadPromise;
    const filename = download.suggestedFilename();
    console.log(`>>> SCENARIO prl-24 :: filename = ${filename}`);

    // Patrón esperado: proveedores-YYYY-MM-DD.csv
    expect(filename).toMatch(/^proveedores-\d{4}-\d{2}-\d{2}\.csv$/);

    await shot(page, 'prl-24-02-tras-descarga');

    console.log('>>> SCENARIO prl-24 :: PASS');
  });

  // -------------------------------------------------------------------------
  // PRL-25: Breadcrumb en ficha de proveedor
  // -------------------------------------------------------------------------
  test('prl-25: Breadcrumb en ficha de proveedor', async ({ page }) => {
    console.log('>>> SCENARIO prl-25 :: inicio breadcrumb ficha proveedor');

    await loginAsPrl(page);

    await page.goto('/proveedores');
    await waitForPageStable(page);

    const rowCount = await page.locator('tbody tr').count();
    if (rowCount === 0) {
      console.log('>>> SCENARIO prl-25 :: SKIP — sin proveedores en lista');
      test.skip(true, 'No hay proveedores para abrir ficha');
      return;
    }

    // El primer enlace/botón "Ver ficha" abre la primera ficha.
    const verFicha = page.getByRole('link', { name: /Ver ficha/i }).first();
    const verFichaCount = await verFicha.count();
    if (verFichaCount === 0) {
      // Fallback: por si renderiza como button en algún branch.
      const verFichaBtn = page.getByRole('button', { name: /Ver ficha/i }).first();
      await expect(verFichaBtn).toBeVisible();
      await verFichaBtn.click();
    } else {
      await expect(verFicha).toBeVisible();
      await verFicha.click();
    }

    await page.waitForURL(/\/proveedores\/[^/]+/, { timeout: 30_000 });
    await waitForPageStable(page);
    await shot(page, 'prl-25-01-ficha-abierta');
    await page.waitForTimeout(PAUSE);

    // Breadcrumb: buscar por rol semántico (más robusto que el selector CSS).
    // El componente shadcn Breadcrumb renderiza <nav aria-label="breadcrumb">
    // pero puede tardar hasta 2s en ser reconocido por el a11y tree.
    const breadcrumb = page.getByRole('navigation', { name: /breadcrumb/i }).first();
    await expect(breadcrumb).toBeVisible({ timeout: 8_000 });

    // Debe contener un link "Proveedores" que apunte a /proveedores.
    const proveedoresLink = page.getByRole('link', { name: /Proveedores/i }).first();
    await expect(proveedoresLink).toBeVisible();

    // El link apunta a /proveedores (o /proveedores?bloqueo=true para bloqueados).
    const href = await proveedoresLink.getAttribute('href');
    expect(href).toMatch(/\/proveedores/i);

    await shot(page, 'prl-25-02-breadcrumb-visible');

    console.log('>>> SCENARIO prl-25 :: PASS');
  });

  // -------------------------------------------------------------------------
  // ADM-20-sortable: Columnas ordenables — cola de validación Dashboard
  // -------------------------------------------------------------------------
  test('adm-20-sortable: Columnas ordenables — cola de validación Dashboard', async ({ page }) => {
    console.log('>>> SCENARIO adm-20-sortable :: inicio cola validación dashboard');

    await loginAsAdmin(page);
    await waitForPageStable(page);

    // El dashboard renderiza MetricCards antes de la tabla; esperamos a que
    // alguna métrica esté visible para asegurar que el layout terminó.
    const dashboardHeading = page.getByRole('heading', { name: /Dashboard/i }).first();
    await expect(dashboardHeading).toBeVisible({ timeout: 15_000 }).catch(() => {});

    await shot(page, 'adm-20-01-dashboard-inicial');
    await page.waitForTimeout(PAUSE);

    // Localizamos la tabla "Cola de validación documental" por su título.
    const colaCard = page
      .locator('div, section, article')
      .filter({ hasText: /Cola de validaci(o|ó)n documental/i })
      .first();

    const hasCola = (await colaCard.count()) > 0;
    if (!hasCola) {
      console.log('>>> SCENARIO adm-20-sortable :: SKIP — sin cola de validación');
      test.skip(true, 'Cola de validación documental no presente en dashboard');
      return;
    }

    // Cabecera "Docs pendientes" — debería estar activa por defecto.
    const docsPendientesHead = colaCard
      .locator('thead th')
      .filter({ hasText: /Docs\s+pendientes/i })
      .first();

    if ((await docsPendientesHead.count()) > 0) {
      await docsPendientesHead.click();
      await page.waitForTimeout(500);
      const sortDocs = await getAriaSort(docsPendientesHead);
      console.log(`>>> SCENARIO adm-20-sortable :: aria-sort docs pendientes = ${sortDocs}`);
      expect(['ascending', 'descending']).toContain(sortDocs);
    } else {
      console.warn('>>> SCENARIO adm-20-sortable :: cabecera Docs pendientes no encontrada');
    }

    await shot(page, 'adm-20-02-docs-pendientes-sorted');
    await page.waitForTimeout(PAUSE);

    // Ahora click en "Proveedor".
    const proveedorHead = colaCard
      .locator('thead th')
      .filter({ hasText: /^Proveedor$/i })
      .first();

    await expect(proveedorHead).toBeVisible();
    await proveedorHead.click();
    await page.waitForTimeout(500);

    const sortProveedor = await getAriaSort(proveedorHead);
    console.log(`>>> SCENARIO adm-20-sortable :: aria-sort proveedor = ${sortProveedor}`);
    expect(['ascending', 'descending']).toContain(sortProveedor);

    await shot(page, 'adm-20-03-proveedor-sorted');

    console.log('>>> SCENARIO adm-20-sortable :: PASS');
  });

  // -------------------------------------------------------------------------
  // ADM-21-sortable: Columnas ordenables — tabla Alertas
  // -------------------------------------------------------------------------
  test('adm-21-sortable: Columnas ordenables — tabla Alertas', async ({ page }) => {
    console.log('>>> SCENARIO adm-21-sortable :: inicio sort alertas admin');

    await loginAsAdmin(page);

    await page.goto('/alertas');
    await waitForPageStable(page);

    const rowCount = await page.locator('tbody tr').count();
    if (rowCount === 0) {
      console.log('>>> SCENARIO adm-21-sortable :: SKIP — tabla de alertas vacía');
      test.skip(true, 'No hay alertas para validar ordenación');
      return;
    }

    await shot(page, 'adm-21-01-alertas-inicial');
    await page.waitForTimeout(PAUSE);

    // SortableHead con sortKey "severidadOrd" — texto visible "Severidad".
    const severidadHead = page.locator('thead th', { hasText: /^Severidad$/i }).first();
    await expect(severidadHead).toBeVisible();

    const sortBefore = await getAriaSort(severidadHead);
    console.log(`>>> SCENARIO adm-21-sortable :: aria-sort inicial = ${sortBefore}`);

    await severidadHead.click();
    await page.waitForTimeout(300);

    const sortAfter = await getAriaSort(severidadHead);
    console.log(`>>> SCENARIO adm-21-sortable :: aria-sort tras click = ${sortAfter}`);
    expect(['ascending', 'descending']).toContain(sortAfter);
    // Tras un click el atributo debe haber cambiado.
    expect(sortAfter).not.toBe(sortBefore);

    await shot(page, 'adm-21-02-severidad-sorted');

    console.log('>>> SCENARIO adm-21-sortable :: PASS');
  });
});
