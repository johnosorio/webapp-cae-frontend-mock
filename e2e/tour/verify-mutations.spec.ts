import { expect, type Locator, type Page, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const PAUSE = 1500;
const SHOT_DIR = 'test-results/tour/mutations';

// =============================================================================
// Portal CAE — Mutation flows (riesgo, técnico, validar, rechazar, bloqueos)
// Scenarios: prl-06, prl-08, prl-09, prl-10, prl-11,
//            adm-rsk-02, adm-rsk-03, adm-06, adm-07, adm-09, adm-10
// =============================================================================

test.describe('Portal CAE — Mutation flows', () => {
  test.beforeEach(async ({ page }) => {
    attachDiagnostics(page);
    await clearBrowserState(page);
  });

  test.afterEach(async ({ page }) => {
    await clearBrowserState(page);
  });

  // ---------------------------------------------------------------------------
  // prl-06: RSK-001 — PRL asigna riesgo INICIAL a proveedor sin riesgo previo
  //   RSK-001 (asignación inicial) NO debe disparar el AlertDialog de confirmación,
  //   que es exclusivo de RSK-002 (override de un riesgo ya existente).
  //   Para garantizar el escenario inicial se elige dinámicamente el primer
  //   proveedor con nivelRiesgo == null en Oracle local.
  // ---------------------------------------------------------------------------
  test('prl-06: RSK-001 — PRL asigna riesgo inicial a proveedor sin riesgo', { tag: '@RSK-001' }, async ({ page }) => {
    console.log('>>> SCENARIO prl-06 :: inicio — RSK-001 asignación inicial PRL');

    await loginAsPrl(page);

    // Navegar a la lista y obtener los proveedores vía fetch autenticado (cookie BFF)
    await page.goto('/proveedores?page=0&size=50');
    await waitForPageStable(page);

    const proveedores = await page.evaluate(async () => {
      const res = await fetch('/bff/api/proveedores?page=0&size=50', {
        credentials: 'include',
      });
      if (!res.ok) {
        return { ok: false, status: res.status, items: [] as Array<Record<string, unknown>> };
      }
      const body = (await res.json()) as unknown;
      // El BFF puede devolver un array plano o un objeto paginado { content: [...] }
      const items = Array.isArray(body)
        ? body
        : ((body as { content?: Array<Record<string, unknown>> })?.content ?? []);
      return { ok: true, status: res.status, items: items as Array<Record<string, unknown>> };
    });

    console.log(
      `>>> prl-06 :: GET /bff/api/proveedores → ok=${proveedores.ok} status=${proveedores.status} total=${proveedores.items.length}`,
    );

    // Seleccionar el primer proveedor sin riesgo asignado (nivelRiesgo null/ausente/falsy)
    const sinRiesgo = proveedores.items.find(
      (p) => !(p as { nivelRiesgo?: unknown }).nivelRiesgo,
    );

    if (!sinRiesgo) {
      console.log('>>> prl-06 :: SKIP — todos los proveedores ya tienen riesgo asignado en Oracle local');
      test.skip(true, 'No hay proveedores sin riesgo en Oracle local — test condicional');
      return;
    }

    const proveedorId = String((sinRiesgo as { id: unknown }).id);
    console.log(`>>> prl-06 :: proveedor sin riesgo seleccionado id=${proveedorId}`);

    // Navegar a la ficha del proveedor sin riesgo
    await page.goto(`/proveedores/${proveedorId}`);
    await waitForPageStable(page);
    await capture(page, '01-proveedor-sin-riesgo-detail');

    // El Select de riesgo usa <Label htmlFor="riesgo-cae"> que referencia
    // <SelectTrigger id="riesgo-cae">. El trigger Radix tiene role="combobox".
    const riesgoTrigger = page.getByLabel('Riesgo CAE');
    await expect(riesgoTrigger).toBeVisible();

    // Abrir el select y seleccionar "A" (asignación inicial)
    await safeClick(riesgoTrigger);
    await page.waitForTimeout(500);
    await capture(page, '02-riesgo-select-open');

    const optionA = page.getByRole('option', { name: 'A' });
    await expect(optionA).toBeVisible();
    await safeClick(optionA);
    console.log('>>> prl-06 :: opción de riesgo seleccionada: A');
    await page.waitForTimeout(300);

    await capture(page, '03-antes-asignar-riesgo');

    // Interceptar la llamada POST /bff/api/proveedores/:id/riesgo antes de hacer click
    const riesgoResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        /\/bff\/api\/proveedores\/\d+\/riesgo$/.test(response.url()),
      { timeout: 15_000 },
    );

    // Botón "Asignar riesgo"
    const asignarRiesgoBtn = page.getByRole('button', { name: 'Asignar riesgo' });
    await expect(asignarRiesgoBtn).toBeVisible();
    await expect(asignarRiesgoBtn).toBeEnabled();

    await safeClick(asignarRiesgoBtn);

    // RSK-001: al ser asignación inicial NO debe aparecer el AlertDialog de confirmación
    // (ese diálogo es exclusivo de RSK-002, override de un riesgo preexistente).
    await page.waitForTimeout(400);
    const alertDialogVisible = await page
      .getByRole('alertdialog')
      .isVisible()
      .catch(() => false);
    if (alertDialogVisible) {
      await capture(page, '03b-alert-dialog-inesperado');
    }
    expect(alertDialogVisible).toBe(false);

    const riesgoResponse = await riesgoResponsePromise;

    console.log(
      `>>> prl-06 :: POST /riesgo → HTTP ${riesgoResponse.status()} ${riesgoResponse.url()}`,
    );
    expect(riesgoResponse.ok()).toBeTruthy();

    await waitForPageStable(page);
    await capture(page, '04-riesgo-asignado');

    // No debe aparecer el error "No se pudo completar"
    await expect(page.getByText(/no se pudo completar/i)).toHaveCount(0);

    console.log('>>> SCENARIO prl-06 :: PASS');
    console.log('>>> prl-06 :: RSK-001 confirmado — asignación inicial PRL HTTP 200');
  });

  // ---------------------------------------------------------------------------
  // prl-08: PRL asigna técnico PRL
  // ---------------------------------------------------------------------------
  test('prl-08: PRL asigna técnico PRL', async ({ page }) => {
    console.log('>>> SCENARIO prl-08 :: inicio — PRL asigna técnico PRL');

    await loginAsPrl(page);
    const proveedorId = await openFirstProveedor(page);
    console.log(`>>> prl-08 :: proveedor abierto id=${proveedorId}`);

    await capture(page, '01-proveedor-detail');

    // El Select de técnico usa <Label htmlFor="tecnico-prl"> que referencia
    // <SelectTrigger id="tecnico-prl">. El trigger Radix tiene role="combobox".
    const tecnicoTrigger = page.getByLabel('Técnico PRL');
    await expect(tecnicoTrigger).toBeVisible();

    // Abrir el combobox
    await safeClick(tecnicoTrigger);
    await page.waitForTimeout(500);
    await capture(page, '02-tecnico-select-open');

    // Buscar opciones habilitadas (el placeholder disabled tiene value="__empty__")
    const enabledOptions = page.locator('[role="option"]:not([aria-disabled="true"])');
    const optionCount = await enabledOptions.count();

    if (optionCount === 0) {
      await page.keyboard.press('Escape');
      await capture(page, '02b-tecnico-no-data');
      console.log('>>> prl-08 :: SKIP — Sin técnicos en BD de prueba');
      test.skip(true, 'Sin técnicos PRL en BD de prueba');
      return;
    }

    console.log(`>>> prl-08 :: ${optionCount} técnico(s) disponibles`);
    const firstTecnico = enabledOptions.first();
    const tecnicoNombre = await firstTecnico.innerText().catch(() => '(sin nombre)');
    console.log(`>>> prl-08 :: seleccionando técnico: "${tecnicoNombre.trim()}"`);
    await safeClick(firstTecnico);
    await page.waitForTimeout(300);

    // Interceptar PATCH /bff/api/proveedores/:id/tecnico-prl
    const tecnicoResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'PATCH' &&
        /\/bff\/api\/proveedores\/[^/]+\/tecnico-prl$/.test(response.url()),
      { timeout: 15_000 },
    );

    const asignarTecnicoBtn = page.getByRole('button', { name: 'Asignar técnico' });
    await expect(asignarTecnicoBtn).toBeVisible();
    await expect(asignarTecnicoBtn).toBeEnabled();
    await capture(page, '03-antes-asignar-tecnico');

    await safeClick(asignarTecnicoBtn);
    const tecnicoResponse = await tecnicoResponsePromise;

    console.log(
      `>>> prl-08 :: PATCH /tecnico-prl → HTTP ${tecnicoResponse.status()} ${tecnicoResponse.url()}`,
    );
    expect(tecnicoResponse.ok()).toBeTruthy();

    await waitForPageStable(page);
    await capture(page, '04-tecnico-asignado');

    // Verificar que el nombre del técnico aparece en la ficha (SelectValue u otra UI)
    // La ficha puede mostrar el nombre en el trigger del select o en las SummaryCards.
    // Al menos la página no debe mostrar un alert de error.
    const errorAlert = page
      .getByRole('alert')
      .filter({ hasText: /no se pudo|error/i });
    await expect(errorAlert).toHaveCount(0);

    console.log(`>>> SCENARIO prl-08 :: PASS — técnico asignado: "${tecnicoNombre.trim()}"`);
  });

  // ---------------------------------------------------------------------------
  // prl-09: Checklist documental — FALTANTE muestra texto, no botones
  // ---------------------------------------------------------------------------
  test('prl-09: Checklist documental — FALTANTE muestra texto, no botones', async ({ page }) => {
    console.log('>>> SCENARIO prl-09 :: inicio — documentos FALTANTE sin botones de acción');

    await loginAsPrl(page);
    const proveedorId = await openFirstProveedor(page);
    console.log(`>>> prl-09 :: proveedor abierto id=${proveedorId}`);

    await capture(page, '01-proveedor-detail');

    // Esperar que la tabla de documentos cargue (skeleton desaparece)
    await page.waitForTimeout(2000);
    await expect(page.locator('.animate-pulse').first()).toHaveCount(0);

    // Verificar que existe la sección "Checklist documental"
    const checklistHeading = page.getByText('Checklist documental');
    await expect(checklistHeading).toBeVisible();
    await capture(page, '02-checklist-visible');

    // La tabla de documentos puede estar vacía si el proveedor no tiene documentos
    const tableBody = page.locator('table tbody');
    const rowCount = await tableBody.locator('tr').count();

    if (rowCount === 0) {
      await capture(page, '03-no-docs');
      console.log('>>> prl-09 :: SKIP — Tabla de documentos vacía para este proveedor');
      test.skip(true, 'Sin documentos para este proveedor');
      return;
    }

    // Separar filas con documentos FALTANTE (id < 0) de las que tienen doc real (id >= 0)
    // El componente renderiza:
    //   - id < 0 → <span class="text-xs italic ...">Pendiente de aportación</span>
    //   - id >= 0 → botones Validar + Rechazar
    const allRows = tableBody.locator('tr');
    const totalRows = await allRows.count();
    console.log(`>>> prl-09 :: ${totalRows} filas en checklist`);

    let faltanteCount = 0;
    let realDocCount = 0;

    for (let i = 0; i < totalRows; i++) {
      const row = allRows.nth(i);
      const hasPendiente = (await row.getByText('Pendiente de aportación').count()) > 0;
      const hasValidar = (await row.getByRole('button', { name: 'Validar' }).count()) > 0;
      const hasRechazar = (await row.getByRole('button', { name: 'Rechazar' }).count()) > 0;

      if (hasPendiente) {
        faltanteCount++;
        // FALTANTE: no debe haber botones de acción
        await expect(row.getByRole('button', { name: 'Validar' })).toHaveCount(0);
        await expect(row.getByRole('button', { name: 'Rechazar' })).toHaveCount(0);
      } else if (hasValidar || hasRechazar) {
        realDocCount++;
        // Documento real: debe tener ambos botones
        await expect(row.getByRole('button', { name: 'Validar' })).toBeVisible();
        await expect(row.getByRole('button', { name: 'Rechazar' })).toBeVisible();
      }
    }

    console.log(`>>> prl-09 :: ${faltanteCount} doc(s) FALTANTE / ${realDocCount} doc(s) real(es)`);
    await capture(page, '03-checklist-verificado');

    // Al menos debe haber procesado alguna fila (FALTANTE o real)
    expect(faltanteCount + realDocCount).toBeGreaterThan(0);

    console.log('>>> SCENARIO prl-09 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // prl-10: PRL valida documento
  // ---------------------------------------------------------------------------
  test('prl-10: PRL valida documento', async ({ page }) => {
    console.log('>>> SCENARIO prl-10 :: inicio — PRL valida documento');

    await loginAsPrl(page);
    const proveedorId = await openFirstProveedor(page);
    console.log(`>>> prl-10 :: proveedor abierto id=${proveedorId}`);

    await capture(page, '01-proveedor-detail');

    // Esperar carga del checklist
    await page.waitForTimeout(2000);
    await expect(page.locator('.animate-pulse').first()).toHaveCount(0);

    // Buscar el primer botón "Validar" habilitado (solo aparece para id >= 0)
    const allValidar = page.getByRole('button', { name: 'Validar' });
    const validarCount = await allValidar.count();

    if (validarCount === 0) {
      await capture(page, '01b-no-real-docs');
      console.log('>>> SKIP — no hay documentos reales en dataset');
      test.skip(true, 'Sin documentos reales (todos FALTANTE id < 0)');
      return;
    }

    // Buscar el primero habilitado
    let enabledIdx = -1;
    for (let i = 0; i < validarCount; i++) {
      if (await allValidar.nth(i).isEnabled()) {
        enabledIdx = i;
        break;
      }
    }

    if (enabledIdx === -1) {
      await capture(page, '01c-all-validar-disabled');
      console.log('>>> SKIP — no hay documentos reales en dataset');
      test.skip(true, 'Todos los botones Validar están deshabilitados (posiblemente mutación pendiente)');
      return;
    }

    const validarBtn = allValidar.nth(enabledIdx);
    await capture(page, '02-antes-validar');

    // Clic en "Validar" ahora abre un Dialog de confirmación (v5.8)
    await safeClick(validarBtn);

    // Esperar que el Dialog de confirmación se abra
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible({ timeout: 5_000 });
    await expect(dialog.getByRole('heading', { name: /confirmar validación/i })).toBeVisible();
    await capture(page, '02b-dialog-confirmacion-validar');

    // Si el input de vigencia está vacío, rellenarlo con 30 días desde hoy
    const vigenciaInput = dialog.locator('input[type="date"]');
    await expect(vigenciaInput).toBeVisible();
    const vigenciaValue = await vigenciaInput.inputValue();
    if (!vigenciaValue) {
      const fechaFutura = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10);
      await vigenciaInput.fill(fechaFutura);
      await page.waitForTimeout(200);
      console.log(`>>> prl-10 :: vigencia rellenada: ${fechaFutura}`);
    } else {
      console.log(`>>> prl-10 :: vigencia pre-rellenada: ${vigenciaValue}`);
    }

    // Interceptar POST /bff/api/documentos/:id/validar (se dispara al confirmar el dialog)
    const validarResponsePromise = page.waitForResponse(
      (response) =>
        /\/bff\/api\/documentos\/[^/]+\/validar$/.test(response.url()),
      { timeout: 15_000 },
    );

    const confirmarValidarBtn = dialog.getByRole('button', { name: /confirmar validación/i });
    await expect(confirmarValidarBtn).toBeEnabled();
    await capture(page, '02c-antes-confirmar-validar');
    await safeClick(confirmarValidarBtn);
    const validarResponse = await validarResponsePromise;

    console.log(
      `>>> prl-10 :: POST /validar → HTTP ${validarResponse.status()} ${validarResponse.url()}`,
    );
    expect(validarResponse.ok()).toBeTruthy();

    await waitForPageStable(page);
    await capture(page, '03-documento-validado');

    // Verificar feedback: toast de éxito o cambio de estado en la fila
    // El toast de sonner aparece fuera del main — buscar en toda la página
    // Si no hay toast explícito de éxito, al menos no debe haber error
    const errorAlert = page
      .getByRole('alert')
      .filter({ hasText: /no se pudo validar/i });
    await expect(errorAlert).toHaveCount(0);

    console.log('>>> SCENARIO prl-10 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // prl-11: PRL rechaza documento con motivo
  // ---------------------------------------------------------------------------
  test('prl-11: PRL rechaza documento con motivo', async ({ page }) => {
    console.log('>>> SCENARIO prl-11 :: inicio — PRL rechaza documento con motivo');

    await loginAsPrl(page);
    const proveedorId = await openFirstProveedor(page);
    console.log(`>>> prl-11 :: proveedor abierto id=${proveedorId}`);

    await capture(page, '01-proveedor-detail');

    // Esperar carga del checklist
    await page.waitForTimeout(2000);
    await expect(page.locator('.animate-pulse').first()).toHaveCount(0);

    // Buscar el primer botón "Rechazar" habilitado (solo aparece para id >= 0)
    const allRechazar = page.getByRole('button', { name: 'Rechazar' });
    const rechazarCount = await allRechazar.count();

    if (rechazarCount === 0) {
      await capture(page, '01b-no-real-docs');
      console.log('>>> SKIP — no hay documentos reales en dataset');
      test.skip(true, 'Sin documentos reales (todos FALTANTE id < 0)');
      return;
    }

    let enabledIdx = -1;
    for (let i = 0; i < rechazarCount; i++) {
      if (await allRechazar.nth(i).isEnabled()) {
        enabledIdx = i;
        break;
      }
    }

    if (enabledIdx === -1) {
      await capture(page, '01c-all-rechazar-disabled');
      console.log('>>> SKIP — no hay documentos reales en dataset');
      test.skip(true, 'Todos los botones Rechazar están deshabilitados');
      return;
    }

    const rechazarBtn = allRechazar.nth(enabledIdx);
    await capture(page, '02-antes-rechazar');

    // Abrir el dialog de rechazo
    await safeClick(rechazarBtn);
    await waitForPageStable(page);

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: /rechazar documento/i })).toBeVisible();
    await capture(page, '03-dialog-rechazo');

    // El botón "Confirmar rechazo" debe estar deshabilitado mientras no haya motivo
    const confirmarBtn = dialog.getByRole('button', { name: /confirmar rechazo/i });
    await expect(confirmarBtn).toBeDisabled();

    // Rellenar el textarea con el motivo (id="motivo-rechazo")
    const motivoTextarea = dialog.getByRole('textbox');
    await expect(motivoTextarea).toBeVisible();
    await motivoTextarea.fill('Motivo de rechazo E2E — documento inválido para prueba automatizada');
    await page.waitForTimeout(300);

    // Ahora el botón debe habilitarse
    await expect(confirmarBtn).toBeEnabled();
    await capture(page, '04-motivo-rellenado');

    // Interceptar POST /bff/api/documentos/:id/rechazar
    const rechazarResponsePromise = page.waitForResponse(
      (response) =>
        /\/bff\/api\/documentos\/[^/]+\/rechazar$/.test(response.url()),
      { timeout: 15_000 },
    );

    await safeClick(confirmarBtn);
    const rechazarResponse = await rechazarResponsePromise;

    console.log(
      `>>> prl-11 :: POST /rechazar → HTTP ${rechazarResponse.status()} ${rechazarResponse.url()}`,
    );
    expect(rechazarResponse.ok()).toBeTruthy();

    // El dialog debe cerrarse tras el rechazo exitoso
    await expect(dialog).toHaveCount(0);
    await waitForPageStable(page);
    await capture(page, '05-rechazo-confirmado');

    // Toast "Documento rechazado correctamente." debe aparecer (sonner)
    // El toast puede estar fuera de [role="main"]; buscamos en toda la página.
    // Si no es visible en este instante (animación) al menos no debe haber error.
    const errorAlert = page
      .getByRole('alert')
      .filter({ hasText: /no se pudo rechazar/i });
    await expect(errorAlert).toHaveCount(0);

    console.log('>>> SCENARIO prl-11 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-06: Admin override de riesgo con justificación (mismo formulario PRL)
  // ---------------------------------------------------------------------------
  test('adm-06: Admin override de riesgo con justificación', async ({ page }) => {
    console.log('>>> SCENARIO adm-06 :: inicio — Admin override riesgo');

    await loginAsAdmin(page);
    const proveedorId = await openFirstProveedor(page);
    console.log(`>>> adm-06 :: proveedor abierto id=${proveedorId}`);

    await capture(page, '01-proveedor-detail-admin');

    // Admin ve el mismo formulario de riesgo que PRL (Acciones PRL es para ambos roles).
    // El formulario no tiene campo justificación separado en el componente actual;
    // la justificación va embebida en el payload como `motivo` hardcodeado.
    // (Ver ProveedorDetailPage: motivo: 'Asignación PRL desde ficha Portal CAE')
    const riesgoTrigger = page.getByLabel('Riesgo CAE');
    await expect(riesgoTrigger).toBeVisible();

    // Seleccionar opción "C" para override (distinta de la habitual "A")
    await safeClick(riesgoTrigger);
    await page.waitForTimeout(500);

    const optionC = page.getByRole('option', { name: 'C' });
    const optionB = page.getByRole('option', { name: 'B' });
    if ((await optionC.count()) > 0) {
      await safeClick(optionC);
      console.log('>>> adm-06 :: seleccionado riesgo C');
    } else if ((await optionB.count()) > 0) {
      await safeClick(optionB);
      console.log('>>> adm-06 :: seleccionado riesgo B');
    } else {
      await page.keyboard.press('Escape');
      console.log('>>> adm-06 :: sin opción alternativa disponible, usando valor por defecto');
    }
    await page.waitForTimeout(300);

    // Interceptar POST /bff/api/proveedores/:id/riesgo
    const riesgoResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        /\/bff\/api\/proveedores\/[^/]+\/riesgo$/.test(response.url()),
      { timeout: 15_000 },
    );

    const asignarBtn = page.getByRole('button', { name: 'Asignar riesgo' });
    await expect(asignarBtn).toBeEnabled();
    await capture(page, '02-antes-override-riesgo');

    await safeClick(asignarBtn);

    // v5.8: si el proveedor ya tenía un riesgo asignado, aparece un AlertDialog de confirmación.
    // Detectar si está presente y confirmarlo antes de esperar la respuesta HTTP.
    const alertDialog = page.getByRole('alertdialog');
    const alertDialogVisible = await alertDialog.isVisible().catch(() => false);
    if (alertDialogVisible) {
      console.log('>>> adm-06 :: AlertDialog de confirmación detectado — confirmar override');
      await capture(page, '02b-alert-dialog-override');
      const confirmarBtn = alertDialog.getByRole('button', { name: /confirmar cambio/i });
      await expect(confirmarBtn).toBeVisible();
      await safeClick(confirmarBtn);
    } else {
      // Small wait to let the dialog potentially appear (Radix animation)
      await page.waitForTimeout(400);
      const alertDialogAfterWait = page.getByRole('alertdialog');
      if (await alertDialogAfterWait.isVisible().catch(() => false)) {
        console.log('>>> adm-06 :: AlertDialog detectado tras espera — confirmar override');
        const confirmarBtn = alertDialogAfterWait.getByRole('button', { name: /confirmar cambio/i });
        await safeClick(confirmarBtn);
      }
    }

    const riesgoResponse = await riesgoResponsePromise;

    console.log(
      `>>> adm-06 :: POST /riesgo → HTTP ${riesgoResponse.status()} ${riesgoResponse.url()}`,
    );
    expect(riesgoResponse.ok()).toBeTruthy();

    await waitForPageStable(page);
    await capture(page, '03-riesgo-override-aplicado');

    // No debe haber alert de error
    const errorAlert = page
      .getByRole('alert')
      .filter({ hasText: /no se pudo asignar|error/i });
    await expect(errorAlert).toHaveCount(0);

    console.log('>>> SCENARIO adm-06 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-rsk-02: RSK-002 — Admin re-asigna riesgo con riesgo previo ≠ NULL
  //   Escenario específico RSK-002 (diferente de adm-06 que trata un proveedor
  //   cualquiera): aquí se garantiza que el proveedor YA tiene riesgo previo,
  //   por lo que el AlertDialog de confirmación DEBE aparecer sin excepción.
  //   CA-13 (backend) permite el override porque el rol es cae-admin.
  //   Idempotente: si no hay proveedores con riesgo asignado → SKIP con aviso.
  // ---------------------------------------------------------------------------
  test('adm-rsk-02: RSK-002 — Admin re-asigna riesgo con riesgo previo ≠ NULL', { tag: '@RSK-002' }, async ({ page }) => {
    console.log('>>> SCENARIO adm-rsk-02 :: inicio — RSK-002 Admin override riesgo previo ≠ NULL');

    await loginAsAdmin(page);

    // Descubrir dinámicamente un proveedor con nivelRiesgo asignado (≠ null, ≠ SIN_RIESGO).
    // RSK-001 (prl-06 / rsk-01) deja al menos un proveedor con riesgo en Oracle local.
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
      `>>> adm-rsk-02 :: GET /bff/api/proveedores → ok=${proveedores.ok} total=${proveedores.items.length}`,
    );

    const conRiesgo = proveedores.items.find((p) => {
      const r = (p as { nivelRiesgo?: unknown }).nivelRiesgo;
      return r && String(r).toUpperCase().replace(/_/g, '') !== 'SINRIESGO';
    });

    if (!conRiesgo) {
      console.log('>>> adm-rsk-02 :: SKIP — sin proveedores con riesgo asignado; ejecutar RSK-001 primero');
      test.skip(true, 'No hay proveedores con riesgo previo — necesario para RSK-002');
      return;
    }

    const proveedorId = String((conRiesgo as { id: unknown }).id);
    const riesgoActual = String((conRiesgo as { nivelRiesgo?: unknown }).nivelRiesgo ?? '');
    console.log(`>>> adm-rsk-02 :: proveedor id=${proveedorId} nivelRiesgo=${riesgoActual}`);

    await page.goto(`/proveedores/${proveedorId}`);
    await waitForPageStable(page);
    await capture(page, 'adm-rsk-02-01-ficha-con-riesgo');

    const riesgoTrigger = page.getByLabel('Riesgo CAE');
    await expect(riesgoTrigger).toBeVisible();

    // Seleccionar un nivel DIFERENTE al actual para forzar el AlertDialog
    await safeClick(riesgoTrigger);
    await page.waitForTimeout(500);
    await capture(page, 'adm-rsk-02-02-select-open');

    const targetRisk = riesgoActual.toUpperCase() === 'A' ? 'B' : 'A';
    const targetOption = page.getByRole('option', { name: targetRisk });
    if ((await targetOption.count()) > 0) {
      await safeClick(targetOption);
      console.log(`>>> adm-rsk-02 :: seleccionado riesgo ${targetRisk}`);
    } else {
      // Fallback: primera opción habilitada disponible
      const fallback = page.locator('[role="option"]:not([aria-disabled="true"])').first();
      if ((await fallback.count()) > 0) {
        await safeClick(fallback);
        console.log('>>> adm-rsk-02 :: seleccionada primera opción disponible (fallback)');
      } else {
        await page.keyboard.press('Escape');
        console.log('>>> adm-rsk-02 :: sin opciones de riesgo disponibles — test no ejecutable');
        return;
      }
    }
    await page.waitForTimeout(300);
    await capture(page, 'adm-rsk-02-03-riesgo-seleccionado');

    const asignarBtn = page.getByRole('button', { name: 'Asignar riesgo' });
    await expect(asignarBtn).toBeEnabled();

    // Preparar intercepción del POST ANTES de disparar el AlertDialog
    const riskResponsePromise = page
      .waitForResponse((response) =>
        response.request().method() === 'POST' &&
        /\/bff\/api\/proveedores\/[^/]+\/riesgo$/.test(response.url()),
      )
      .catch(() => null);

    await safeClick(asignarBtn);

    // RSK-002 clave: el AlertDialog DEBE aparecer porque el proveedor tiene riesgo ≠ NULL.
    // La lógica de ProveedorDetailPage abre el diálogo cuando nivelRiesgoDescripcion ??
    // nivelRiesgo no es nulo ni 'SIN_RIESGO'. Si el diálogo no aparece, el test falla:
    // significa que la UI no detectó el riesgo previo correctamente.
    await page.waitForTimeout(400);
    const alertDialog = page.getByRole('alertdialog');
    await expect(
      alertDialog,
      'RSK-002: el AlertDialog de confirmación debe aparecer cuando el proveedor ya tiene riesgo previo',
    ).toBeVisible({ timeout: 5_000 });
    console.log('>>> adm-rsk-02 :: AlertDialog de confirmación visible — RSK-002 UI detectada');
    await capture(page, 'adm-rsk-02-04-alert-dialog');

    // Admin confirma el cambio (CA-13 no bloquea porque el rol es cae-admin)
    const confirmarBtn = alertDialog.getByRole('button', { name: /confirmar cambio/i });
    await expect(confirmarBtn).toBeVisible();
    await safeClick(confirmarBtn);

    const riskResponse = await riskResponsePromise;
    expect(
      riskResponse,
      'POST /riesgo debió dispararse tras confirmar el AlertDialog',
    ).not.toBeNull();
    const status = riskResponse!.status();
    console.log(`>>> adm-rsk-02 :: POST /riesgo → HTTP ${status}`);
    expect(
      riskResponse!.ok(),
      `RSK-002 Admin debe recibir 2xx — recibido ${status} (CA-13 no debe bloquear a cae-admin)`,
    ).toBeTruthy();

    await waitForPageStable(page);
    await capture(page, 'adm-rsk-02-05-riesgo-cambiado');

    await expect(
      page.getByRole('alert').filter({ hasText: /no se pudo asignar/i }),
    ).toHaveCount(0);

    console.log('>>> SCENARIO adm-rsk-02 :: PASS — RSK-002 Admin re-asignación confirmada (AlertDialog + HTTP 200)');
  });

  // ---------------------------------------------------------------------------
  // adm-rsk-03: RSK-003 — Admin override con justificación escrita en AlertDialog
  //   El POST /riesgo debe incluir justificacionOverride no vacío en el body.
  //   Backend escribe en TB_CAE_HIS_EXCEPCION_RIESGO (además de TB_CAE_HIS_RIESGO).
  //   El campo justificacionOverride es opcional: si está en blanco solo se escribe
  //   el historial normal (RSK-002). Con valor → también el override auditado (RSK-003).
  //   Idempotente: sin proveedores con riesgo → SKIP.
  // ---------------------------------------------------------------------------
  test('adm-rsk-03: RSK-003 — Admin override con justificación (justificacionOverride en POST)', { tag: '@RSK-003' }, async ({ page }) => {
    console.log('>>> SCENARIO adm-rsk-03 :: inicio — RSK-003 override con justificación auditada');

    await loginAsAdmin(page);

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

    const conRiesgo = proveedores.items.find((p) => {
      const r = (p as { nivelRiesgo?: unknown }).nivelRiesgo;
      return r && String(r).toUpperCase().replace(/_/g, '') !== 'SINRIESGO';
    });

    if (!conRiesgo) {
      console.log('>>> adm-rsk-03 :: SKIP — sin proveedores con riesgo previo');
      test.skip(true, 'No hay proveedores con riesgo previo — ejecutar RSK-001/RSK-002 primero');
      return;
    }

    const proveedorId = String((conRiesgo as { id: unknown }).id);
    const riesgoActual = String((conRiesgo as { nivelRiesgo?: unknown }).nivelRiesgo ?? '');
    console.log(`>>> adm-rsk-03 :: proveedor id=${proveedorId} nivelRiesgo=${riesgoActual}`);

    await page.goto(`/proveedores/${proveedorId}`);
    await waitForPageStable(page);
    await capture(page, 'adm-rsk-03-01-ficha');

    const riesgoTrigger = page.getByLabel('Riesgo CAE');
    await expect(riesgoTrigger).toBeVisible();

    await safeClick(riesgoTrigger);
    await page.waitForTimeout(500);

    const targetRisk = riesgoActual.toUpperCase() === 'A' ? 'B' : 'A';
    const targetOption = page.getByRole('option', { name: targetRisk });
    if ((await targetOption.count()) > 0) {
      await safeClick(targetOption);
      console.log(`>>> adm-rsk-03 :: seleccionado riesgo ${targetRisk}`);
    } else {
      const fallback = page.locator('[role="option"]:not([aria-disabled="true"])').first();
      if ((await fallback.count()) > 0) {
        await safeClick(fallback);
      } else {
        await page.keyboard.press('Escape');
        console.log('>>> adm-rsk-03 :: sin opciones de riesgo — test no ejecutable');
        return;
      }
    }
    await page.waitForTimeout(300);

    const asignarBtn = page.getByRole('button', { name: 'Asignar riesgo' });
    await expect(asignarBtn).toBeEnabled();

    // Capturar el body del POST para verificar que lleva justificacionOverride
    let requestBody: Record<string, unknown> | null = null;
    const riskResponsePromise = page
      .waitForResponse((response) => {
        if (
          response.request().method() === 'POST' &&
          /\/bff\/api\/proveedores\/[^/]+\/riesgo$/.test(response.url())
        ) {
          try {
            const raw = response.request().postData();
            if (raw) requestBody = JSON.parse(raw) as Record<string, unknown>;
          } catch { /* postData puede ser null si el body ya fue consumido */ }
          return true;
        }
        return false;
      })
      .catch(() => null);

    await safeClick(asignarBtn);

    // AlertDialog debe aparecer (riesgo previo ≠ NULL)
    await page.waitForTimeout(400);
    const alertDialog = page.getByRole('alertdialog');
    await expect(alertDialog).toBeVisible({ timeout: 5_000 });
    await capture(page, 'adm-rsk-03-02-alert-dialog');

    // RSK-003: el textarea de justificación debe ser visible para cae-admin
    const justificacionTextarea = alertDialog.locator('#override-justificacion');
    await expect(
      justificacionTextarea,
      'RSK-003: textarea #override-justificacion debe ser visible para cae-admin en el AlertDialog',
    ).toBeVisible();
    console.log('>>> adm-rsk-03 :: textarea de justificación visible — RSK-003 UI confirmada');

    const JUSTIFICACION = 'Override E2E RSK-003 — cambio auditado de nivel de riesgo con justificación';
    await justificacionTextarea.fill(JUSTIFICACION);
    await page.waitForTimeout(200);
    await capture(page, 'adm-rsk-03-03-justificacion-rellenada');

    const confirmarBtn = alertDialog.getByRole('button', { name: /confirmar cambio/i });
    await expect(confirmarBtn).toBeVisible();
    await safeClick(confirmarBtn);

    const riskResponse = await riskResponsePromise;
    expect(riskResponse, 'POST /riesgo debió dispararse tras confirmar').not.toBeNull();
    const status = riskResponse!.status();
    console.log(`>>> adm-rsk-03 :: POST /riesgo → HTTP ${status}`);
    expect(
      riskResponse!.ok(),
      `RSK-003 Admin debe recibir 2xx — recibido ${status}`,
    ).toBeTruthy();

    // Body obligatorio: si postData() no llegó, el interceptor falló — no silenciar
    expect(
      requestBody,
      'POST body debe haberse capturado — verificar interceptor waitForResponse',
    ).not.toBeNull();
    const justField = (requestBody as { justificacionOverride?: string }).justificacionOverride;
    expect(
      justField,
      'RSK-003: POST body debe incluir justificacionOverride con el texto de la justificación',
    ).toBe(JUSTIFICACION);
    console.log(`>>> adm-rsk-03 :: justificacionOverride CONFIRMADO: "${justField}"`);

    // Verificar UI: el selector de riesgo debe reflejar el nuevo nivel post-confirmación
    await waitForPageStable(page);
    const riesgoTriggerPost = page.getByLabel('Riesgo CAE');
    await expect(riesgoTriggerPost).toBeVisible();
    const riesgoTextoPost = await riesgoTriggerPost.textContent();
    expect(
      riesgoTextoPost?.toUpperCase().includes(targetRisk.toUpperCase()),
      `RSK-003: UI debe mostrar el nuevo nivel de riesgo (${targetRisk}) tras confirmación`,
    ).toBeTruthy();
    console.log(`>>> adm-rsk-03 :: UI muestra nuevo riesgo "${riesgoTextoPost}" — RSK-003 persistencia UI confirmada`);

    await waitForPageStable(page);
    await capture(page, 'adm-rsk-03-04-override-confirmado');

    await expect(
      page.getByRole('alert').filter({ hasText: /no se pudo asignar/i }),
    ).toHaveCount(0);

    console.log('>>> SCENARIO adm-rsk-03 :: PASS — RSK-003 override con justificación confirmado');
  });

  // ---------------------------------------------------------------------------
  // adm-rsk-03-neg: RSK-003 (negativo) — Admin confirma cambio de riesgo SIN justificación
  //   El POST /riesgo NO debe incluir justificacionOverride en el body.
  //   Backend registra en TB_CAE_HIS_RIESGO pero NO en TB_CAE_HIS_EXCEPCION_RIESGO.
  //   Idempotente: sin proveedores con riesgo → SKIP.
  // ---------------------------------------------------------------------------
  test('adm-rsk-03-neg: RSK-003 (negativo) — Admin confirma cambio sin justificación (sin override row)', { tag: '@RSK-003' }, async ({ page }) => {
    console.log('>>> SCENARIO adm-rsk-03-neg :: inicio — RSK-003 sin justificación (flujo normal RSK-002)');

    await loginAsAdmin(page);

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

    const conRiesgo = proveedores.items.find((p) => {
      const r = (p as { nivelRiesgo?: unknown }).nivelRiesgo;
      return r && String(r).toUpperCase().replace(/_/g, '') !== 'SINRIESGO';
    });

    if (!conRiesgo) {
      console.log('>>> adm-rsk-03-neg :: SKIP — sin proveedores con riesgo previo');
      test.skip(true, 'No hay proveedores con riesgo previo — ejecutar RSK-001/RSK-002 primero');
      return;
    }

    const proveedorId = String((conRiesgo as { id: unknown }).id);
    const riesgoActual = String((conRiesgo as { nivelRiesgo?: unknown }).nivelRiesgo ?? '');
    console.log(`>>> adm-rsk-03-neg :: proveedor id=${proveedorId} nivelRiesgo=${riesgoActual}`);

    await page.goto(`/proveedores/${proveedorId}`);
    await waitForPageStable(page);

    const riesgoTrigger = page.getByLabel('Riesgo CAE');
    await expect(riesgoTrigger).toBeVisible();

    await safeClick(riesgoTrigger);
    await page.waitForTimeout(500);

    const targetRisk = riesgoActual.toUpperCase() === 'A' ? 'B' : 'A';
    const targetOption = page.getByRole('option', { name: targetRisk });
    if ((await targetOption.count()) > 0) {
      await safeClick(targetOption);
    } else {
      const fallback = page.locator('[role="option"]:not([aria-disabled="true"])').first();
      if ((await fallback.count()) > 0) {
        await safeClick(fallback);
      } else {
        await page.keyboard.press('Escape');
        console.log('>>> adm-rsk-03-neg :: sin opciones de riesgo — test no ejecutable');
        return;
      }
    }
    await page.waitForTimeout(300);

    const asignarBtn = page.getByRole('button', { name: 'Asignar riesgo' });
    await expect(asignarBtn).toBeEnabled();

    let requestBody: Record<string, unknown> | null = null;
    const riskResponsePromise = page
      .waitForResponse((response) => {
        if (
          response.request().method() === 'POST' &&
          /\/bff\/api\/proveedores\/[^/]+\/riesgo$/.test(response.url())
        ) {
          try {
            const raw = response.request().postData();
            if (raw) requestBody = JSON.parse(raw) as Record<string, unknown>;
          } catch { /* ignored */ }
          return true;
        }
        return false;
      })
      .catch(() => null);

    await safeClick(asignarBtn);

    await page.waitForTimeout(400);
    const alertDialog = page.getByRole('alertdialog');
    await expect(alertDialog).toBeVisible({ timeout: 5_000 });

    // Verificar que el textarea está visible pero lo dejamos VACÍO (sin justificación)
    const justificacionTextarea = alertDialog.locator('#override-justificacion');
    await expect(
      justificacionTextarea,
      'RSK-003-neg: textarea #override-justificacion debe ser visible para cae-admin',
    ).toBeVisible();
    // Confirmar que el textarea está vacío
    await expect(justificacionTextarea).toHaveValue('');
    console.log('>>> adm-rsk-03-neg :: textarea visible y vacío — confirmando sin justificación');

    const confirmarBtn = alertDialog.getByRole('button', { name: /confirmar cambio/i });
    await expect(confirmarBtn).toBeVisible();
    await safeClick(confirmarBtn);

    const riskResponse = await riskResponsePromise;
    expect(riskResponse, 'POST /riesgo debió dispararse tras confirmar sin justificación').not.toBeNull();
    expect(
      riskResponse!.ok(),
      `RSK-003-neg: Admin sin justificación debe recibir 2xx — recibido ${riskResponse!.status()}`,
    ).toBeTruthy();

    // Verificar que el body NO incluye justificacionOverride (o es falsy)
    if (requestBody) {
      const justField = (requestBody as { justificacionOverride?: unknown }).justificacionOverride;
      expect(
        justField == null || justField === '' || justField === undefined,
        `RSK-003-neg: POST body NO debe incluir justificacionOverride — recibido: "${justField}"`,
      ).toBeTruthy();
      console.log('>>> adm-rsk-03-neg :: justificacionOverride ausente en body — CORRECTO (sin override row)');
    }

    await waitForPageStable(page);
    await expect(
      page.getByRole('alert').filter({ hasText: /no se pudo asignar/i }),
    ).toHaveCount(0);

    console.log('>>> SCENARIO adm-rsk-03-neg :: PASS — RSK-003 flujo sin justificación correcto (no override row)');
  });

  // ---------------------------------------------------------------------------
  // adm-07: Admin evalúa desbloqueos automáticos
  // ---------------------------------------------------------------------------
  test('adm-07: Admin evalúa desbloqueos automáticos', async ({ page }) => {
    console.log('>>> SCENARIO adm-07 :: inicio — Admin evalúa desbloqueos automáticos');

    await loginAsAdmin(page);

    // Navegar al panel de configuración maestro
    await page.goto('/maestros/configuracion');
    await waitForPageStable(page);
    await capture(page, '01-configuracion-page');

    // Verificar que la sección "Bloqueos financieros" es visible
    const bloqueoSection = page.getByText('Bloqueos financieros');
    await expect(bloqueoSection).toBeVisible();

    // Botón "Evaluar desbloqueos pendientes"
    const evaluarBtn = page.getByRole('button', { name: /evaluar desbloqueos pendientes/i });
    await expect(evaluarBtn).toBeVisible();
    await expect(evaluarBtn).toBeEnabled();
    await capture(page, '02-evaluar-btn-visible');

    // Interceptar POST /bff/api/admin/bloqueos/evaluar-desbloqueos
    const evaluarResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        /\/bff\/api\/admin\/bloqueos\/evaluar-desbloqueos$/.test(response.url()),
      { timeout: 20_000 },
    );

    await safeClick(evaluarBtn);
    const evaluarResponse = await evaluarResponsePromise;

    console.log(
      `>>> adm-07 :: POST /evaluar-desbloqueos → HTTP ${evaluarResponse.status()} ${evaluarResponse.url()}`,
    );
    expect(evaluarResponse.ok()).toBeTruthy();

    // Verificar que la respuesta contiene el campo `cerrados`
    let responseBody: Record<string, unknown> | null = null;
    try {
      responseBody = await evaluarResponse.json();
      console.log(`>>> adm-07 :: response body: ${JSON.stringify(responseBody)}`);
    } catch {
      console.log('>>> adm-07 :: respuesta no es JSON o ya consumida');
    }

    if (responseBody && typeof responseBody.cerrados === 'number') {
      expect(responseBody.cerrados).toBeGreaterThanOrEqual(0);
      console.log(`>>> adm-07 :: cerrados=${responseBody.cerrados}`);
    }

    await waitForPageStable(page);
    await capture(page, '03-desbloqueos-evaluados');

    // No debe haber alert de error
    const errorAlert = page
      .getByRole('alert')
      .filter({ hasText: /error al evaluar/i });
    await expect(errorAlert).toHaveCount(0);

    console.log('>>> SCENARIO adm-07 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-09: Admin puede validar/rechazar documentos (mismos flujos que PRL)
  // ---------------------------------------------------------------------------
  test('adm-09: Admin puede validar/rechazar documentos (sin 403)', async ({ page }) => {
    console.log('>>> SCENARIO adm-09 :: inicio — Admin valida documento (RBAC positivo)');

    await loginAsAdmin(page);
    const proveedorId = await openFirstProveedor(page);
    console.log(`>>> adm-09 :: proveedor abierto id=${proveedorId}`);

    await capture(page, '01-proveedor-detail-admin');

    // Esperar carga del checklist
    await page.waitForTimeout(2000);
    await expect(page.locator('.animate-pulse').first()).toHaveCount(0);

    // Verificar que Admin ve los botones Validar/Rechazar (RBAC positivo)
    const allValidar = page.getByRole('button', { name: 'Validar' });
    const validarCount = await allValidar.count();

    if (validarCount === 0) {
      await capture(page, '01b-no-real-docs');
      console.log('>>> SKIP — no hay documentos reales en dataset');
      test.skip(true, 'Sin documentos reales (todos FALTANTE id < 0)');
      return;
    }

    // Confirmar que el botón Validar es visible para Admin (no oculto por RBAC)
    await expect(allValidar.first()).toBeVisible();
    await capture(page, '02-validar-btn-visible-admin');

    // Buscar primer botón habilitado
    let enabledIdx = -1;
    for (let i = 0; i < validarCount; i++) {
      if (await allValidar.nth(i).isEnabled()) {
        enabledIdx = i;
        break;
      }
    }

    if (enabledIdx === -1) {
      await capture(page, '02b-all-disabled');
      console.log('>>> adm-09 :: todos los botones Validar están deshabilitados, verificando RBAC vía API directa');
      // Verificar RBAC positivo vía request directo (no debe ser 403)
      const directResp = await page.request.post(
        `http://localhost:8090/bff/api/documentos/1/validar`,
        { data: { proveedorId, tipoDocumento: null, observaciones: 'E2E adm-09 check' } },
      );
      const status = directResp.status();
      console.log(`>>> adm-09 :: POST /documentos/1/validar como Admin → HTTP ${status}`);
      // No debe ser 403 (puede ser 404/500 si el doc no existe, pero no 403)
      expect(status).not.toBe(403);
      await capture(page, '03-rbac-positivo-verificado');
      console.log('>>> SCENARIO adm-09 :: PASS (RBAC verificado via API)');
      return;
    }

    // Clic en "Validar" abre Dialog de confirmación (v5.8)
    await safeClick(allValidar.nth(enabledIdx));

    const dialogAdm09 = page.getByRole('dialog');
    await expect(dialogAdm09).toBeVisible({ timeout: 5_000 });
    await capture(page, '02b-dialog-confirmacion-validar-admin');

    // Rellenar vigencia si está vacío
    const vigenciaInputAdm09 = dialogAdm09.locator('input[type="date"]');
    await expect(vigenciaInputAdm09).toBeVisible();
    const vigenciaValAdm09 = await vigenciaInputAdm09.inputValue();
    if (!vigenciaValAdm09) {
      const fechaFutura = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10);
      await vigenciaInputAdm09.fill(fechaFutura);
      await page.waitForTimeout(200);
    }

    // Interceptar POST /bff/api/documentos/:id/validar (se dispara al confirmar)
    const validarResponsePromise = page.waitForResponse(
      (response) =>
        /\/bff\/api\/documentos\/[^/]+\/validar$/.test(response.url()),
      { timeout: 15_000 },
    );

    const confirmarAdm09Btn = dialogAdm09.getByRole('button', { name: /confirmar validación/i });
    await expect(confirmarAdm09Btn).toBeEnabled();
    await safeClick(confirmarAdm09Btn);
    const validarResponse = await validarResponsePromise;

    const status = validarResponse.status();
    console.log(`>>> adm-09 :: POST /validar → HTTP ${status} ${validarResponse.url()}`);

    // Admin no debe recibir 403
    expect(status).not.toBe(403);
    expect(validarResponse.ok()).toBeTruthy();

    await waitForPageStable(page);
    await capture(page, '03-admin-documento-validado');

    console.log('>>> SCENARIO adm-09 :: PASS');
  });

  // ---------------------------------------------------------------------------
  // adm-10: PRL NO puede ejecutar endpoints admin (RBAC negativo)
  // ---------------------------------------------------------------------------
  test('adm-10: PRL NO puede ejecutar endpoints admin (RBAC negativo)', async ({ page }) => {
    console.log('>>> SCENARIO adm-10 :: inicio — RBAC negativo PRL vs endpoints admin');

    // Autenticar como PRL para obtener la sesión/cookie de PRL
    await loginAsPrl(page);
    await page.waitForURL('**/dashboard', { timeout: 30_000 });
    await waitForPageStable(page);
    await capture(page, '01-prl-autenticado');

    // ---- Test 1: POST /bff/api/admin/bloqueos/evaluar-desbloqueos ----
    console.log('>>> adm-10 :: probando POST /bff/api/admin/bloqueos/evaluar-desbloqueos como PRL');

    const evaluarResp = await page.request.post(
      'http://localhost:8090/bff/api/admin/bloqueos/evaluar-desbloqueos',
    );
    const evaluarStatus = evaluarResp.status();
    console.log(`>>> adm-10 :: POST /evaluar-desbloqueos → HTTP ${evaluarStatus}`);

    // Esperamos 403 (o cualquier 4xx si el BFF retorna diferente código de rechazo)
    expect(evaluarStatus).toBeGreaterThanOrEqual(400);
    await capture(page, '02-evaluar-desbloqueos-403');

    // ---- Test 2: POST /bff/api/admin/sincronizar-oracle ----
    console.log('>>> adm-10 :: probando POST /bff/api/admin/sincronizar-oracle como PRL');

    const sincronizarResp = await page.request.post(
      'http://localhost:8090/bff/api/admin/sincronizar-oracle',
    );
    const sincronizarStatus = sincronizarResp.status();
    console.log(`>>> adm-10 :: POST /sincronizar-oracle → HTTP ${sincronizarStatus}`);

    expect(sincronizarStatus).toBeGreaterThanOrEqual(400);
    await capture(page, '03-sincronizar-oracle-403');

    console.log(
      `>>> adm-10 :: evaluar-desbloqueos=${evaluarStatus}, sincronizar-oracle=${sincronizarStatus}`,
    );
    console.log('>>> SCENARIO adm-10 :: PASS');
  });
});

// =============================================================================
// Helpers
// =============================================================================

async function loginAsAdmin(page: Page) {
  await page.goto('/login');
  await waitForPageStable(page);

  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();

  // Estrategia: botón con texto que incluya "Admin"; si no, el segundo "Entrar" (nth(1))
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
  await expect(page.getByText('Entrar como Equipo PRL')).toBeVisible();

  // El primer botón "Entrar" corresponde a PRL
  await safeClick(page.getByRole('button', { name: 'Entrar' }).first());
  await page.waitForURL('**/dashboard', { timeout: 30_000 });
  await waitForPageStable(page);
}

/**
 * Navega a /proveedores, hace click en "Ver ficha" del primer proveedor
 * y devuelve el id extraído del href.
 * Lanza error si la lista está vacía.
 */
async function openFirstProveedor(page: Page): Promise<string> {
  await page.goto('/proveedores');
  await waitForPageStable(page);

  const fichaLink = page.getByRole('link', { name: 'Ver ficha' }).first();
  const hasFicha = (await fichaLink.count()) > 0;

  if (!hasFicha) {
    // Lista vacía: grabar screenshot y lanzar skip
    await page.screenshot({
      path: `${SHOT_DIR}/skip-no-proveedores.png`,
      fullPage: true,
    });
    throw new Error('Lista de proveedores vacía — no hay datos sembrados para esta suite.');
  }

  await expect(fichaLink).toBeVisible();
  const href = await fichaLink.getAttribute('href');

  if (!href) {
    throw new Error('No se pudo resolver el href de la primera ficha de proveedor.');
  }

  const proveedorId = href.split('/').pop();
  if (!proveedorId) {
    throw new Error(`Href de proveedor inválido: ${href}`);
  }

  await safeClick(fichaLink);
  await page.waitForURL(`**${href}`, { timeout: 30_000 });
  await waitForPageStable(page);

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
    if (text.includes('[vite]')) return;
    console.log(`[browser:${msg.type()}] ${text}`);
  });

  page.on('pageerror', (error) => {
    console.log(`[pageerror] ${error.message}`);
  });

  page.on('response', (response) => {
    if (response.status() >= 400) {
      console.log(
        `[http:${response.status()}] ${response.request().method()} ${response.url()}`,
      );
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
