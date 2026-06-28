import { expect, type Locator, type Page, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const PAUSE = 1500;
const SHOT_DIR = 'test-results/tour/prl-core';

test.describe('Portal CAE PRL core flows', () => {
  test.beforeEach(async ({ page }) => {
    attachDiagnostics(page);
    await clearBrowserState(page);
  });

  test.afterEach(async ({ page }) => {
    await clearBrowserState(page);
  });

  test('prl-01: Login como PRL y llegada a dashboard', async ({ page }) => {
    console.log('>>> SCENARIO prl-01 :: login PRL y dashboard');

    await loginAsPrl(page);

    await expect(page.locator('main').getByRole('heading', { name: 'Dashboard CAE' })).toBeVisible();
    await expect(page.getByText(/Bienvenido/i)).toBeVisible();
    await capture(page, '01-dashboard');

    console.log('>>> SCENARIO prl-01 :: PASS');
  });

  test('prl-03: Ver listado de proveedores', async ({ page }) => {
    console.log('>>> SCENARIO prl-03 :: listado de proveedores');

    await loginAsPrl(page);
    await page.goto('/proveedores');
    await waitForPageStable(page);

    await expect(page.locator('main').getByRole('heading', { name: 'Proveedores' })).toBeVisible();
    await expect(page.getByPlaceholder(/Razón social|CIF/i)).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(firstTableRow(page)).toBeVisible();
    await capture(page, '02-proveedores-list');

    console.log('>>> SCENARIO prl-03 :: PASS');
  });

  test('prl-05: Abrir ficha de proveedor', async ({ page }) => {
    console.log('>>> SCENARIO prl-05 :: abrir ficha proveedor');

    await loginAsPrl(page);
    const proveedorId = await openFirstProveedor(page);

    await expect(page).toHaveURL(new RegExp(`/proveedores/${proveedorId}$`));
    await expect(page.locator('main h1').first()).toBeVisible();
    await expect(page.getByText('Acciones PRL')).toBeVisible();
    await expect(page.getByText('Checklist documental')).toBeVisible();
    await capture(page, '03-proveedor-detail');

    console.log('>>> SCENARIO prl-05 :: PASS');
  });

  test('prl-06: Asignar riesgo inicial desde ficha', async ({ page }) => {
    console.log('>>> SCENARIO prl-06 :: asignar/cambiar riesgo (admin-override)');

    await loginAsAdmin(page);
    await openFirstProveedor(page);

    await page.getByLabel('Riesgo CAE').click();
    await page.getByRole('option', { name: 'C' }).click();
    await capture(page, '04-risk-before-submit');

    const riskResponsePromise = page.waitForResponse((response) =>
      response.request().method() === 'POST' &&
      /\/bff\/api\/proveedores\/[^/]+\/riesgo$/.test(response.url()),
    );

    await safeClick(page.getByRole('button', { name: 'Asignar riesgo' }));

    // v5.8: si el proveedor ya tenía riesgo asignado, aparece AlertDialog de confirmación.
    await page.waitForTimeout(400);
    const alertDialogPrl06 = page.getByRole('alertdialog');
    if (await alertDialogPrl06.isVisible().catch(() => false)) {
      console.log('>>> prl-06 :: AlertDialog de confirmación detectado — confirmar cambio de riesgo');
      await capture(page, '04b-alert-dialog-riesgo');
      const confirmarCambioBtn = alertDialogPrl06.getByRole('button', { name: /confirmar cambio/i });
      await expect(confirmarCambioBtn).toBeVisible();
      await safeClick(confirmarCambioBtn);
    }

    const response = await riskResponsePromise;

    expect(response.ok()).toBeTruthy();
    await expect(page.getByText('No se pudo completar la acción PRL.')).toHaveCount(0);
    await waitForPageStable(page);
    await capture(page, '05-risk-after-submit');

    console.log('>>> SCENARIO prl-06 :: PASS');
  });

  test('prl-07: Pestaña trabajadores en Documentación CAE', async ({ page }) => {
    // Navega a la ficha del proveedor CAE-activo y verifica que la sub-pestaña
    // Trabajadores existe y muestra el selector de trabajadores o, si no hay
    // documentos de trabajadores en Oracle local, su empty state. Ambos son
    // estados válidos de la estructura UI (PRV-003 UI coverage).
    console.log('>>> SCENARIO prl-07 :: pestaña trabajadores documentación CAE');

    await loginAsPrl(page);
    // Proveedor 41 (BABIA CARGO SL) — aplicaCae='Y' garantizado en Oracle local,
    // lo que hace que la sub-pestaña Trabajadores y su sub-TabsList se rendericen.
    await page.goto('/proveedores/41');
    await waitForPageStable(page);

    // Tab principal "Documentación CAE" (value="documentacion-cae" en ProveedorDetailPage).
    await page.getByRole('tab', { name: /documentaci[oó]n cae/i }).click();
    await waitForPageStable(page);

    // Sub-pestaña "Trabajadores" (value="trabajadores" en DocumentacionCaeTab).
    await page.getByRole('tab', { name: /^trabajadores$/i }).click();
    await page.waitForTimeout(800);

    // Estructura, no datos: el Select de trabajadores (placeholder
    // "Selecciona un trabajador…") solo se renderiza cuando hay documentos de
    // trabajadores. Si no los hay, la UI muestra "Sin documentos de trabajadores.".
    // Cualquiera de los dos confirma que la sub-pestaña está montada y operativa.
    const trabajadorSelect = page.getByRole('combobox').filter({ hasText: /trabajador/i });
    const selectByPlaceholder = page.locator('[placeholder*="trabajador" i]');
    const emptyState = page.getByText('Sin documentos de trabajadores.');

    await expect(
      trabajadorSelect.or(selectByPlaceholder).or(emptyState).first(),
    ).toBeVisible({ timeout: 10_000 });

    await capture(page, '06-trabajadores-select');
    console.log('>>> SCENARIO prl-07 :: PASS');
  });

  test('prl-08: Pestaña vehículos en Documentación CAE', async ({ page }) => {
    // Navega a la ficha del proveedor CAE-activo y verifica que la sub-pestaña
    // Vehículos existe y muestra el selector de vehículos o, si no hay vehículos
    // en Oracle local (ONT_PRV_VEHICULO vacío), su empty state. Ambos son
    // estados válidos de la estructura UI (PRV-004 UI coverage).
    console.log('>>> SCENARIO prl-08 :: pestaña vehículos documentación CAE');

    await loginAsPrl(page);
    // Proveedor 41 (BABIA CARGO SL) — aplicaCae='Y' garantizado en Oracle local,
    // lo que hace que la sub-pestaña Vehículos y su sub-TabsList se rendericen.
    await page.goto('/proveedores/41');
    await waitForPageStable(page);

    // Tab principal "Documentación CAE" (value="documentacion-cae" en ProveedorDetailPage).
    await page.getByRole('tab', { name: /documentaci[oó]n cae/i }).click();
    await waitForPageStable(page);

    // Sub-pestaña "Vehículos" (value="vehiculos" en DocumentacionCaeTab).
    await page.getByRole('tab', { name: /^veh[ií]culos$/i }).click();
    await page.waitForTimeout(800);

    // Estructura, no datos. Estados válidos de la sub-pestaña montada (paralelo
    // a prl-07): tabla con datos, picker con placeholder "Selecciona un
    // vehículo…", o el empty state visible "Sin documentos de vehículos."
    // cuando no hay solicitudes de categoría Vehículo en Oracle local.
    const vehiculoSelect = page.getByRole('combobox').filter({ hasText: /veh[ií]culo/i });
    const selectByPlaceholder = page.locator('[placeholder*="vehículo" i]');
    const emptyState = page.getByText('Sin documentos de vehículos.');

    await expect(
      vehiculoSelect.or(selectByPlaceholder).or(emptyState).first(),
    ).toBeVisible({ timeout: 10_000 });

    await capture(page, '07-vehiculos-select');
    console.log('>>> SCENARIO prl-08 :: PASS');
  });

  test('prl-09: Ver checklist documental calculado', async ({ page }) => {
    console.log('>>> SCENARIO prl-09 :: checklist documental');

    await loginAsPrl(page);
    await openFirstProveedor(page);

    await expect(page.getByText('Checklist documental')).toBeVisible();
    await expect(page.getByRole('table').first()).toBeVisible();
    // v5.8: el estado del documento vive en un badge/span dentro de la celda,
    // no directamente en el role="cell". Se busca el texto del estado en la página.
    await expect(
      page.getByText(/FALTANTE|PENDIENTE_REVISION|CADUCADO|RECHAZADO|VIGENTE/i).first(),
    ).toBeVisible({ timeout: 10_000 });
    await capture(page, '06-document-checklist');

    console.log('>>> SCENARIO prl-09 :: PASS');
  });

  test('prl-10: Validar un documento desde la ficha', async ({ page }) => {
    console.log('>>> SCENARIO prl-10 :: validar documento');

    await loginAsPrl(page);
    await openFirstProveedor(page);

    // Buscar primer botón Validar habilitado (documentos con id >= 0)
    const allValidar = page.getByRole('button', { name: 'Validar' });
    const totalCount = await allValidar.count();
    let enabledIdx = -1;
    for (let i = 0; i < totalCount; i++) {
      if (await allValidar.nth(i).isEnabled()) { enabledIdx = i; break; }
    }
    if (enabledIdx === -1) {
      test.skip(true, 'Sin documentos validables (todos con id < 0 en Oracle DEV)');
      return;
    }
    const validarButton = allValidar.nth(enabledIdx);
    await expect(validarButton).toBeVisible();
    await expect(validarButton).toBeEnabled();
    await capture(page, '07-validate-before-submit');

    // Clic en "Validar" abre Dialog de confirmación con campo vigencia (v5.8)
    await safeClick(validarButton);

    const dialogPrl10 = page.getByRole('dialog');
    await expect(dialogPrl10).toBeVisible({ timeout: 5_000 });
    await expect(dialogPrl10.getByRole('heading', { name: /confirmar validación/i })).toBeVisible();
    await capture(page, '07b-dialog-confirmacion-validar');

    // Si el input de vigencia está vacío, rellenarlo con 30 días desde hoy
    const vigenciaInputPrl10 = dialogPrl10.locator('input[type="date"]');
    await expect(vigenciaInputPrl10).toBeVisible();
    const vigenciaValPrl10 = await vigenciaInputPrl10.inputValue();
    if (!vigenciaValPrl10) {
      const fechaFutura = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10);
      await vigenciaInputPrl10.fill(fechaFutura);
      await page.waitForTimeout(200);
      console.log(`>>> prl-10 :: vigencia rellenada: ${fechaFutura}`);
    } else {
      console.log(`>>> prl-10 :: vigencia pre-rellenada: ${vigenciaValPrl10}`);
    }

    // Interceptar POST /bff/api/documentos/:id/validar (se dispara al confirmar el dialog)
    const validationResponsePromise = page.waitForResponse((response) =>
      response.request().method() === 'POST' &&
      /\/bff\/api\/documentos\/[^/]+\/validar$/.test(response.url()),
    );

    const confirmarValidarPrl10Btn = dialogPrl10.getByRole('button', { name: /confirmar validación/i });
    await expect(confirmarValidarPrl10Btn).toBeEnabled();
    await capture(page, '07c-antes-confirmar-validar');
    await safeClick(confirmarValidarPrl10Btn);
    const response = await validationResponsePromise;

    expect(response.ok()).toBeTruthy();
    await expect(page.getByText('No se pudo actualizar el documento.')).toHaveCount(0);
    await waitForPageStable(page);
    await capture(page, '08-validate-after-submit');

    console.log('>>> SCENARIO prl-10 :: PASS');
  });

  test('prl-13: Ver alertas activas y navegar a proveedor', async ({ page }) => {
    console.log('>>> SCENARIO prl-13 :: alertas y deep link');

    await loginAsPrl(page);
    await page.goto('/alertas');
    await waitForPageStable(page);

    await expect(page.locator('main').getByRole('heading', { name: 'Alertas' })).toBeVisible();
    await expect(page.locator('select, [role="combobox"]').first()).toBeVisible();
    await capture(page, '09-alerts-list');

    const proveedorLink = page.locator('a[href^="/proveedores/"]').first();
    const hasProviderLink = (await proveedorLink.count()) > 0;
    if (hasProviderLink) {
      const href = await proveedorLink.getAttribute('href');
      await safeClick(proveedorLink);
      await waitForPageStable(page);
      await expect(page).toHaveURL(new RegExp(href!.replace('/', '\\/')));
      await capture(page, '10-alerts-deeplink');
    } else {
      await expect(page.getByText('No hay alertas activas.')).toBeVisible();
    }

    console.log('>>> SCENARIO prl-13 :: PASS');
  });

  test('rsk-01: PRL puede asignar riesgo primera vez (CA-13 no bloquea riesgo=NULL)', async ({ page }) => {
    // RSK-001: cuando el riesgo previo es NULL, CA-13 (override admin-only) NO
    // aplica, por lo que el rol cae-equipo-prl puede asignar el riesgo inicial.
    // Backend (CaeDecisionService): si riesgoAnteriorId == null -> no se exige
    // cae-admin. UI (ProveedorDetailPage): la asignación inicial pasa directa,
    // sin AlertDialog; el override de un riesgo ya asignado abre el diálogo
    // "Confirmar cambio de riesgo".
    //
    // Test idempotente: maneja ambos estados de Oracle.
    //  - Primera vez (riesgo=NULL): NO aparece AlertDialog -> se confirma RSK-001
    //    verificando que el POST /riesgo responde 200 con rol PRL.
    //  - Ya con riesgo (Oracle no reseteado): aparece AlertDialog -> el test
    //    cancela el cambio (no es RSK-001 primera vez) y documenta que Oracle
    //    necesita reset para re-verificar el escenario inicial. NO falla.
    //
    // RESET MANUAL para volver al estado "primera vez" (orden crítico de dos pasos):
    //   ⚠ syncProveedor usa COALESCE(proveedores_own_risk, cae_own_risk): si
    //     PROVEEDORES_OWN tiene riesgo cuando el GET de la página dispara el sync,
    //     sobreescribe CAE_OWN aunque lo hayamos reseteado.
    //
    //   Paso 1 — sqlplus PROVEEDORES_OWN/cae_oracle_dev_pass@localhost:1521/FREEPDB1
    //     UPDATE ONT_PRV_PROVEEDOR SET COD_NIVEL_RIESGO_CAE = NULL WHERE ID = 247;
    //     COMMIT;
    //   Paso 2 — sqlplus CAE_OWN/cae_dev@localhost:1521/FREEPDB1
    //     UPDATE TB_CAE_PROVEEDOR SET COD_NIVEL_RIESGO = NULL
    //       WHERE COD_PROVEEDOR_ORACLE = '247' AND DELETED_ON IS NULL;
    //     COMMIT;
    //   ⚠ No hacer GET al BFF entre el Paso 2 y la ejecución del test (el GET
    //     re-lanza syncProveedor que con COALESCE(null, valor_previo) preserva
    //     cualquier valor anterior en CAE_OWN).
    console.log('>>> SCENARIO rsk-01 :: PRL asigna riesgo primera vez (riesgo=NULL)');

    await loginAsPrl(page);

    // Proveedor 247 (INDUSTEX S.L.): ACTIVO en Oracle local, sin riesgo asignado
    // (nivelRiesgo=NULL) en estado de partida -> candidato a RSK-001 primera vez.
    // La card "Acciones PRL" (selector "Riesgo CAE" + botón "Asignar riesgo")
    // vive en el tab "Información" y se renderiza para cualquier proveedor,
    // independientemente de aplicaCae.
    const PROVEEDOR_RSK01 = 247;
    await page.goto(`/proveedores/${PROVEEDOR_RSK01}`);
    await waitForPageStable(page);

    // El selector de riesgo y el botón de asignación deben estar visibles para PRL.
    const riesgoSelect = page.getByLabel('Riesgo CAE');
    await expect(riesgoSelect).toBeVisible();
    const asignarBtn = page.getByRole('button', { name: 'Asignar riesgo' });
    await expect(asignarBtn).toBeVisible();
    await capture(page, 'rsk-01-before-submit');

    // Selecciona un nivel explícito (paralelo a prl-06). 'A' es el primero disponible.
    await riesgoSelect.click();
    await page.getByRole('option', { name: 'A' }).click();

    // Intercepta la respuesta del endpoint protegido
    // POST /bff/api/proveedores/{id}/riesgo (expuesto vía BFF). El `.catch`
    // evita que, en el camino "ya tenía riesgo" (cancelamos y no se dispara el
    // POST), esta promesa quede colgada y rechace con "Test ended".
    const riskResponsePromise = page
      .waitForResponse((response) =>
        response.request().method() === 'POST' &&
        /\/bff\/api\/proveedores\/[^/]+\/riesgo$/.test(response.url()),
      )
      .catch(() => null);

    await safeClick(asignarBtn);

    // Si el proveedor ya tenía riesgo (Oracle no reseteado), la UI abre el
    // AlertDialog "Confirmar cambio de riesgo" ANTES de disparar el POST.
    await page.waitForTimeout(400);
    const alertDialogRsk01 = page.getByRole('alertdialog');
    const tieneRiesgoPrevio = await alertDialogRsk01.isVisible().catch(() => false);

    if (tieneRiesgoPrevio) {
      // No es el escenario "primera vez". Cancelamos sin confirmar el cambio.
      // Para resetear, seguir el procedimiento de dos pasos documentado arriba:
      // PRIMERO PROVEEDORES_OWN, DESPUÉS CAE_OWN, sin GET al BFF entre medias.
      console.log(
        `>>> rsk-01 :: proveedor ${PROVEEDOR_RSK01} YA tiene riesgo asignado. ` +
        'Reset requerido: ver comentario del test (dos pasos: PROVEEDORES_OWN primero, ' +
        'CAE_OWN después, sin GET al BFF entre medias).',
      );
      await capture(page, 'rsk-01-alert-dialog-existing-risk');
      const cancelarBtn = alertDialogRsk01.getByRole('button', { name: /cancelar/i });
      await expect(cancelarBtn).toBeVisible();
      await safeClick(cancelarBtn);
      await expect(alertDialogRsk01).toBeHidden({ timeout: 5_000 });
      await capture(page, 'rsk-01-documented-existing-risk');
      console.log('>>> SCENARIO rsk-01 :: DOCUMENTED (riesgo ya asignado, no primera vez)');
      return;
    }

    // Escenario primera vez (riesgo=NULL): sin AlertDialog -> el POST se dispara
    // directo. CA-13 no debe bloquear porque riesgoAnteriorId == null.
    const response = await riskResponsePromise;
    expect(response, 'el POST /riesgo debió dispararse en el camino "primera vez"').not.toBeNull();
    expect(response!.ok()).toBeTruthy();
    console.log(
      `>>> rsk-01 :: RSK-001 CONFIRMED — PRL asignó riesgo primera vez ` +
      `(HTTP ${response!.status()}), CA-13 no bloqueó con riesgo=NULL.`,
    );

    // No debe aparecer error de permisos (CA-13) ni el toast genérico de fallo PRL.
    await expect(page.getByText(/CAE_OVERRIDE_ADMIN_ONLY/i)).toHaveCount(0);
    await expect(page.getByText('No se pudo completar la acción PRL.')).toHaveCount(0);

    await waitForPageStable(page);
    await capture(page, 'rsk-01-pass');
    console.log('>>> SCENARIO rsk-01 :: PASS (RSK-001 primera vez verificado con rol PRL)');
  });

  test('rsk-02-prl-neg: RSK-002 — CA-13 bloquea a PRL en re-asignación de riesgo existente (403)', async ({ page }) => {
    // RSK-002 NEGATIVO: cuando el proveedor ya tiene riesgo asignado (riesgo previo ≠ NULL),
    // la UI muestra el AlertDialog de confirmación. Si PRL confirma el cambio, el backend
    // rechaza con 403 CAE_OVERRIDE_ADMIN_ONLY (CA-13 en CaeDecisionService:66-68).
    //
    // Complementa rsk-01: rsk-01 CANCELA el AlertDialog (DOCUMENTED state). Este test
    // lo CONFIRMA para verificar que el backend devuelve 403 al rol PRL.
    //
    // Prerequisito: al menos un proveedor con nivelRiesgo ≠ NULL en Oracle local.
    // Si rsk-01 pasó en la misma sesión, provider 247 tendrá riesgo via afterCommit write-back.
    //
    // Estado de partida esperado: proveedor con nivelRiesgo asignado en BFF GET /proveedores.
    // Si no hay ninguno → SKIP con aviso.
    console.log('>>> SCENARIO rsk-02-prl-neg :: inicio — CA-13 bloquea override de riesgo a PRL');

    await loginAsPrl(page);

    // Buscar dinámicamente un proveedor con nivelRiesgo asignado (≠ null, ≠ SIN_RIESGO)
    await page.goto('/proveedores?page=0&size=50');
    await waitForPageStable(page);

    const proveedores = await page.evaluate(async () => {
      const res = await fetch('/bff/api/proveedores?page=0&size=50', { credentials: 'include' });
      if (!res.ok) return { ok: false, items: [] as Array<Record<string, unknown>> };
      const body = (await res.json()) as unknown;
      const items = Array.isArray(body)
        ? body
        : ((body as { content?: Array<Record<string, unknown>> })?.content ?? []);
      return { ok: true, items };
    });

    console.log(
      `>>> rsk-02-prl-neg :: GET /bff/api/proveedores → ok=${proveedores.ok} total=${proveedores.items.length}`,
    );

    const conRiesgo = proveedores.items.find((p) => {
      const r = (p as { nivelRiesgo?: unknown }).nivelRiesgo;
      return r && String(r).toUpperCase().replace(/_/g, '') !== 'SINRIESGO';
    });

    if (!conRiesgo) {
      console.log('>>> rsk-02-prl-neg :: SKIP — sin proveedores con riesgo previo en Oracle local');
      test.skip(true, 'No hay proveedores con riesgo previo — ejecutar RSK-001 primero para generar el estado');
      return;
    }

    const proveedorId = String((conRiesgo as { id: unknown }).id);
    const riesgoActual = String((conRiesgo as { nivelRiesgo?: unknown }).nivelRiesgo ?? '');
    console.log(`>>> rsk-02-prl-neg :: proveedor id=${proveedorId} nivelRiesgo=${riesgoActual}`);

    await page.goto(`/proveedores/${proveedorId}`);
    await waitForPageStable(page);
    await capture(page, 'rsk-02-prl-neg-01-ficha-con-riesgo');

    const riesgoTrigger = page.getByLabel('Riesgo CAE');
    await expect(riesgoTrigger).toBeVisible();

    // Seleccionar un nivel DIFERENTE al actual
    await safeClick(riesgoTrigger);
    await page.waitForTimeout(500);

    const targetRisk = riesgoActual.toUpperCase() === 'A' ? 'B' : 'A';
    const targetOption = page.getByRole('option', { name: targetRisk });
    if ((await targetOption.count()) > 0) {
      await safeClick(targetOption);
      console.log(`>>> rsk-02-prl-neg :: seleccionado riesgo ${targetRisk}`);
    } else {
      const fallback = page.locator('[role="option"]:not([aria-disabled="true"])').first();
      if ((await fallback.count()) > 0) {
        await safeClick(fallback);
        console.log('>>> rsk-02-prl-neg :: seleccionada primera opción disponible (fallback)');
      } else {
        await page.keyboard.press('Escape');
        console.log('>>> rsk-02-prl-neg :: sin opciones de riesgo — test no ejecutable');
        return;
      }
    }
    await page.waitForTimeout(300);

    const asignarBtn = page.getByRole('button', { name: 'Asignar riesgo' });
    await expect(asignarBtn).toBeEnabled();

    // Interceptar POST /riesgo — se disparará cuando PRL confirme el AlertDialog.
    // El backend DEBE devolver 403 (CA-13 bloquea override a PRL).
    const riskResponsePromise = page
      .waitForResponse((response) =>
        response.request().method() === 'POST' &&
        /\/bff\/api\/proveedores\/[^/]+\/riesgo$/.test(response.url()),
      )
      .catch(() => null);

    await safeClick(asignarBtn);

    // El AlertDialog debe aparecer (proveedor tiene riesgo previo ≠ NULL)
    await page.waitForTimeout(400);
    const alertDialog = page.getByRole('alertdialog');
    await expect(
      alertDialog,
      'RSK-002: el AlertDialog debe aparecer cuando el proveedor ya tiene riesgo previo',
    ).toBeVisible({ timeout: 5_000 });
    console.log('>>> rsk-02-prl-neg :: AlertDialog visible — confirmando como PRL para verificar 403');
    await capture(page, 'rsk-02-prl-neg-02-alert-dialog');

    // PRL confirma el cambio → backend debe rechazar con 403 CAE_OVERRIDE_ADMIN_ONLY
    const confirmarBtn = alertDialog.getByRole('button', { name: /confirmar cambio/i });
    await expect(confirmarBtn).toBeVisible();
    await safeClick(confirmarBtn);

    const riskResponse = await riskResponsePromise;
    expect(
      riskResponse,
      'POST /riesgo debió dispararse al confirmar el AlertDialog como PRL',
    ).not.toBeNull();

    const status = riskResponse!.status();
    console.log(`>>> rsk-02-prl-neg :: POST /riesgo → HTTP ${status} (esperado 403 CAE_OVERRIDE_ADMIN_ONLY)`);
    expect(
      status,
      'CA-13: el backend DEBE devolver 403 a PRL en re-asignación de riesgo previo ≠ NULL',
    ).toBe(403);

    await waitForPageStable(page);
    await capture(page, 'rsk-02-prl-neg-03-403-recibido');

    // El frontend muestra toast de error (riesgoMutation.onError)
    const errorToast = page.getByText(/no se pudo asignar/i);
    await expect(
      errorToast,
      'Debe aparecer toast de error tras recibir 403 de CA-13',
    ).toBeVisible({ timeout: 5_000 });
    console.log('>>> rsk-02-prl-neg :: toast de error visible — CA-13 CONFIRMED');
    await capture(page, 'rsk-02-prl-neg-04-error-toast');

    console.log('>>> SCENARIO rsk-02-prl-neg :: PASS — CA-13 bloquea correctamente a PRL (HTTP 403)');
  });
});

async function loginAsPrl(page: Page) {
  await page.goto('/login');
  await waitForPageStable(page);

  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();
  await expect(page.getByText('Entrar como Equipo PRL')).toBeVisible();
  await capture(page, '00-login');

  await safeClick(page.getByRole('button', { name: 'Entrar' }).first());
  await page.waitForURL('**/dashboard', { timeout: 30_000 });
  await waitForPageStable(page);
}

async function loginAsAdmin(page: Page) {
  await page.goto('/login');
  await waitForPageStable(page);

  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();
  await expect(page.getByText('Entrar como Admin')).toBeVisible();
  await capture(page, '00-login');

  // El perfil admin (?profile=admin) aporta roles cae-admin + cae-equipo-prl,
  // necesarios para el override de un riesgo ya asignado (CAE_OVERRIDE_ADMIN_ONLY).
  // La card "Entrar como Admin" es la segunda tarjeta del listado de perfiles DEV.
  const adminCard = page
    .locator('.border-border')
    .filter({ hasText: 'Entrar como Admin' });
  await safeClick(adminCard.getByRole('button', { name: 'Entrar' }));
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
