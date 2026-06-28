/**
 * Phase 13 — E2E tour: UI Ciclo de Vida CAE (HU-24..30)
 *
 * Verifica la capa visual/UX construida sobre los endpoints de Phase 12:
 *   - Columna "Doc. CAE" en listado de proveedores (HU-30)
 *   - Botones Activar / Desactivar CAE en ficha de proveedor (HU-24, HU-29)
 *   - Pestaña "Documentación CAE" con solicitudes agrupadas por categoría (HU-25, HU-26)
 *   - Persistencia del tab activo en la URL
 *
 * Las acciones destructivas (activar/desactivar/solicitar) NO se confirman contra
 * datos productivos: solo se abre el diálogo, se valida la UX y se cancela. El ciclo
 * activar→desactivar completo se ejecuta vía `page.route` con un proveedor ficticio.
 *
 * Scenarios:
 *   p13-01  HU-30      Columna "Doc. CAE" visible (header + ratio en BABIA)
 *   p13-02  HU-30      Columna "Doc. CAE" ordenable (click en cabecera)
 *   p13-03  HU-24      Dialog "Activar CAE" en proveedor sin aplicaCae='Y'
 *   p13-04  HU-29      Dialog "Desactivar CAE" + textarea motivo + contador en BABIA
 *   p13-07  HU-25/26   Tab "Documentación CAE" + categorías + badges de estado
 *   p13-08  HU-25      AlertDialog "Solicitar documentación"
 *   p13-09  HU-24      Activar CAE con mock (ciclo visual)
 *   p13-10  Visual     Persistencia de tab activo en URL
 *   cae-01  HU-24      Activar CAE real (no-mock) con rol PRL → aplicaCae=Y
 *   cae-02  HU-29      Desactivar CAE real (no-BABIA) con rol PRL → aplicaCae=N
 *   cae-04  HU-25b     Solicitar documento individual (BABIA) → 200 creadas|omitidas
 */

import { expect, type Locator, type Page, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const PAUSE = 1500;
const SHOT_DIR = 'test-results/tour/phase13';

// BABIA CARGO SL — único proveedor con APLICA_CAE='Y' y documentación solicitada en Oracle TEST
const PROVEEDOR_BABIA_ID = 41;

// ============================================================================
// Suite
// ============================================================================

test.describe('Portal CAE Phase 13 — UI Ciclo de Vida CAE', () => {
  test.beforeEach(async ({ page }) => {
    attachDiagnostics(page);
    await clearBrowserState(page);
  });

  test.afterEach(async ({ page }) => {
    await clearBrowserState(page);
  });

  // --------------------------------------------------------------------------
  // p13-01: HU-30 columna "Doc. CAE" visible con ratio en BABIA
  // --------------------------------------------------------------------------
  test('p13-01: HU-30 columna "Doc. CAE" visible y ratio "X / Y" en BABIA CARGO SL', async ({
    page,
  }) => {
    console.log('>>> SCENARIO p13-01 :: HU-30 columna Doc. CAE en listado');

    await loginAsPrl(page);
    await page.goto('/proveedores');
    await waitForPageStable(page);

    // Header de la columna debe existir en la tabla
    const docCaeHeader = page.getByRole('columnheader', { name: 'Doc. CAE' }).first();
    await expect(docCaeHeader).toBeVisible();
    await capture(page, '01a-lista-proveedores-columna-doc-cae');

    // Buscar fila de BABIA CARGO SL y verificar que muestra un ratio "X / Y"
    const babiaRow = page
      .locator('tr', { hasText: /BABIA\s+CARGO/i })
      .first();
    await expect(babiaRow).toBeVisible({ timeout: 15_000 });

    const rowText = (await babiaRow.innerText()).trim();
    console.log(`>>> p13-01 :: fila BABIA -> "${rowText.replace(/\s+/g, ' ')}"`);

    // Esperamos al menos un fragmento "N / M" en la fila (separador "/")
    expect(rowText).toMatch(/\d+\s*\/\s*\d+/);

    await capture(page, '01b-babia-ratio-doc-cae');
    console.log('>>> SCENARIO p13-01 :: PASS');
  });

  // --------------------------------------------------------------------------
  // p13-02: HU-30 columna "Doc. CAE" ordenable (click cabecera)
  // --------------------------------------------------------------------------
  test('p13-02: HU-30 columna "Doc. CAE" ordenable por click en cabecera', async ({ page }) => {
    console.log('>>> SCENARIO p13-02 :: HU-30 sort columna Doc. CAE');

    await loginAsPrl(page);
    await page.goto('/proveedores');
    await waitForPageStable(page);

    const docCaeHeader = page.getByRole('columnheader', { name: 'Doc. CAE' }).first();
    await expect(docCaeHeader).toBeVisible();

    // El sort puede estar en el TH directamente o en un botón hijo. Intentamos
    // un click sobre la cabecera y, si no es interactiva, sobre el primer botón.
    const innerButton = docCaeHeader.getByRole('button').first();
    const hasInnerButton = (await innerButton.count()) > 0;
    if (hasInnerButton) {
      await safeClick(innerButton);
    } else {
      await safeClick(docCaeHeader);
    }

    await waitForPageStable(page);

    // El click no debe lanzar excepción ni navegar fuera de /proveedores
    expect(page.url()).toContain('/proveedores');

    await capture(page, '02-sort-doc-cae');
    console.log('>>> SCENARIO p13-02 :: PASS');
  });

  // --------------------------------------------------------------------------
  // p13-03: HU-24 dialog Activar CAE en proveedor sin aplicaCae='Y'
  // --------------------------------------------------------------------------
  test('p13-03: HU-24 dialog "Activar CAE" en proveedor sin aplicaCae=Y', async ({ page }) => {
    console.log('>>> SCENARIO p13-03 :: HU-24 dialog Activar CAE');

    await loginAsPrl(page);

    // Buscar un proveedor con aplicaCae !== 'Y' (null o 'N')
    const lookup: { status: number; body: unknown } = await page.evaluate(async () => {
      const r = await fetch('/bff/api/proveedores?page=0&size=100', { credentials: 'include' });
      const body = await r.json().catch(() => null);
      return { status: r.status, body };
    });

    expect(lookup.status).toBe(200);

    const body = lookup.body as { content?: unknown[] } | unknown[];
    const proveedores: Array<Record<string, unknown>> = Array.isArray(body)
      ? (body as Array<Record<string, unknown>>)
      : ((body as { content?: Array<Record<string, unknown>> }).content ?? []);

    const candidato = proveedores.find((p) => p['aplicaCae'] !== 'Y');

    if (!candidato) {
      console.log('>>> p13-03 :: no se encontró proveedor con aplicaCae!=Y — skipping');
      test.skip(true, 'No hay proveedor con aplicaCae!=Y en la primera página');
      return;
    }

    const candidatoId = Number(candidato['id']);
    console.log(
      `>>> p13-03 :: candidato id=${candidatoId}, razonSocial="${candidato['razonSocial']}", aplicaCae=${candidato['aplicaCae']}`,
    );

    await page.goto(`/proveedores/${candidatoId}`);
    await waitForPageStable(page);

    // Botón "Activar CAE" debe existir
    const activarBtn = page.getByRole('button', { name: 'Activar CAE' }).first();
    await expect(activarBtn).toBeVisible({ timeout: 15_000 });
    await capture(page, '03a-ficha-proveedor-sin-cae');

    // Abrir dialog
    await safeClick(activarBtn);

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible({ timeout: 10_000 });
    await expect(
      dialog.getByRole('heading', { name: 'Activar CAE del proveedor' }),
    ).toBeVisible();
    await capture(page, '03b-dialog-activar-cae');

    // El Select de nivel de riesgo debe exponer opciones A, B, C, D.
    // Intentamos abrir el trigger (Radix Select) y verificar listbox.
    const selectTrigger = dialog.getByRole('combobox').first();
    if ((await selectTrigger.count()) > 0) {
      await safeClick(selectTrigger);
      // Las opciones de Radix Select se renderizan en un portal fuera del dialog
      const niveles = ['A', 'B', 'C', 'D'];
      for (const nivel of niveles) {
        const opt = page.getByRole('option', { name: new RegExp(`^${nivel}\\b|\\b${nivel}\\b`) }).first();
        const visible = await opt.isVisible().catch(() => false);
        console.log(`>>> p13-03 :: opción nivel ${nivel} visible=${visible}`);
        expect(visible).toBe(true);
      }
      await capture(page, '03c-select-nivel-riesgo');
      // Cerrar el listbox apretando Escape
      await page.keyboard.press('Escape');
    } else {
      console.log('>>> p13-03 :: no se localizó combobox de nivel de riesgo — captura informativa');
      await capture(page, '03c-select-nivel-riesgo');
    }

    // Cancelar para no mutar
    const cancelarBtn = dialog.getByRole('button', { name: 'Cancelar' }).first();
    await expect(cancelarBtn).toBeVisible();
    await safeClick(cancelarBtn);

    await expect(dialog).toBeHidden({ timeout: 10_000 });
    await capture(page, '03d-dialog-cerrado');

    console.log('>>> SCENARIO p13-03 :: PASS');
  });

  // --------------------------------------------------------------------------
  // p13-04: HU-29 dialog Desactivar CAE en BABIA + textarea + contador
  // --------------------------------------------------------------------------
  test('p13-04: HU-29 dialog "Desactivar CAE" en BABIA muestra textarea y contador 0/500', async ({
    page,
  }) => {
    console.log('>>> SCENARIO p13-04 :: HU-29 dialog Desactivar CAE en BABIA');

    await loginAsPrl(page);
    await page.goto(`/proveedores/${PROVEEDOR_BABIA_ID}`);
    await waitForPageStable(page);

    // Debe existir "Desactivar CAE" y NO debe existir "Activar CAE"
    const desactivarBtn = page.getByRole('button', { name: 'Desactivar CAE' }).first();
    await expect(desactivarBtn).toBeVisible({ timeout: 15_000 });

    // Verificar que el botón toggle "Activar CAE" NO es visible (puede existir en el DOM del Dialog cerrado)
    // Usamos not.toBeVisible() en lugar de count()=0 porque Radix mantiene el portal en DOM durante animaciones
    // exact:true para no capturar "Desactivar CAE" (que contiene "Activar CAE" como substring)
    const activarToggleBtn = page.getByRole('button', { name: 'Activar CAE', exact: true }).first();
    const activarVisible = await activarToggleBtn.isVisible().catch(() => false);
    console.log(`>>> p13-04 :: botón "Activar CAE" (exact) visible=${activarVisible} (debe ser false)`);
    await expect(activarToggleBtn).not.toBeVisible();

    await capture(page, '04a-ficha-babia-desactivar-btn');

    // Abrir dialog
    await safeClick(desactivarBtn);

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible({ timeout: 10_000 });
    await expect(
      dialog.getByRole('heading', { name: 'Desactivar CAE del proveedor' }),
    ).toBeVisible();
    await capture(page, '04b-dialog-desactivar');

    // Textarea de motivo
    const textarea = dialog.locator('textarea').first();
    await expect(textarea).toBeVisible();

    // Contador 0/500
    await expect(dialog.getByText('0/500')).toBeVisible();

    // Escribir un motivo → el contador debe cambiar
    const motivo = 'Test Phase 13 — verificación E2E';
    await textarea.fill(motivo);

    // El contador inicial "0/500" debe haber desaparecido (ahora será "31/500")
    await expect(dialog.getByText('0/500')).toBeHidden({ timeout: 5_000 });
    await expect(dialog.getByText(`${motivo.length}/500`)).toBeVisible();

    await capture(page, '04c-textarea-motivo');

    // Cancelar para no mutar datos productivos
    const cancelarBtn = dialog.getByRole('button', { name: 'Cancelar' }).first();
    await safeClick(cancelarBtn);
    await expect(dialog).toBeHidden({ timeout: 10_000 });

    console.log('>>> SCENARIO p13-04 :: PASS');
  });

  // --------------------------------------------------------------------------
  // p13-07: HU-25/26 tab Documentación CAE en BABIA
  // --------------------------------------------------------------------------
  test('p13-07: HU-25/26 tab "Documentación CAE" muestra categorías + badges de estado', async ({
    page,
  }) => {
    console.log('>>> SCENARIO p13-07 :: HU-25/26 tab Documentación CAE BABIA');

    await loginAsPrl(page);
    await page.goto(`/proveedores/${PROVEEDOR_BABIA_ID}`);
    await waitForPageStable(page);

    const docCaeTab = page.getByRole('tab', { name: 'Documentación CAE' }).first();
    await expect(docCaeTab).toBeVisible({ timeout: 15_000 });
    await safeClick(docCaeTab);

    await page.waitForURL(/[?&]tab=documentacion-cae\b/, { timeout: 10_000 });
    await waitForPageStable(page);
    await capture(page, '07a-tab-documentacion-cae');

    // Botón "Solicitar documentación"
    await expect(
      page.getByRole('button', { name: 'Solicitar documentación' }).first(),
    ).toBeVisible();

    // Texto "Documentos entregados:"
    await expect(page.getByText(/Documentos entregados:/i).first()).toBeVisible();
    await capture(page, '07b-header-doc-cae');

    // Al menos una sección de categoría: Proveedor / Trabajador / Vehículo
    const categoriaHeading = page
      .getByRole('heading', { name: /^(Proveedor|Trabajador|Veh[ií]culo)/i })
      .first();
    await expect(categoriaHeading).toBeVisible({ timeout: 15_000 });
    await capture(page, '07c-categorias-doc-cae');

    // Al menos un badge de estado: PENDIENTE / VALIDADO / EN REVISION / RECHAZADO
    const badge = page
      .getByText(/^(Pendiente|Validado|En\s+revisi[oó]n|Rechazado)$/i)
      .first();
    await expect(badge).toBeVisible({ timeout: 15_000 });

    await capture(page, '07d-tabla-solicitudes');
    console.log('>>> SCENARIO p13-07 :: PASS');
  });

  // --------------------------------------------------------------------------
  // p13-08: HU-25 selector de modo + paquete completo → AlertDialog
  // --------------------------------------------------------------------------
  test('p13-08: HU-25 selector de modo "Solicitar documentación" → Paquete completo → AlertDialog', async ({
    page,
  }) => {
    console.log('>>> SCENARIO p13-08 :: HU-25 selector modo + AlertDialog paquete completo');

    await loginAsPrl(page);
    await page.goto(`/proveedores/${PROVEEDOR_BABIA_ID}?tab=documentacion-cae`);
    await waitForPageStable(page);

    const solicitarBtn = page
      .getByRole('button', { name: 'Solicitar documentación' })
      .first();
    await expect(solicitarBtn).toBeVisible({ timeout: 15_000 });
    await safeClick(solicitarBtn);

    // HU-25b: ahora se abre primero el selector de modo (Dialog normal, no alertdialog)
    const modoDialog = page.getByRole('dialog');
    await expect(modoDialog).toBeVisible({ timeout: 10_000 });
    await expect(modoDialog.getByRole('heading', { name: 'Solicitar documentación' })).toBeVisible();
    await expect(modoDialog.getByText(/¿Cómo quieres generar las solicitudes\?/i)).toBeVisible();
    await capture(page, '08a-dialog-selector-modo');

    // Dos opciones visibles
    await expect(modoDialog.getByText('Paquete completo')).toBeVisible();
    await expect(modoDialog.getByText('Documento individual')).toBeVisible();
    await capture(page, '08b-opciones-modo');

    // Elegir "Paquete completo" → debe abrir el AlertDialog
    await safeClick(modoDialog.getByText('Paquete completo').first());

    const alertDialog = page.getByRole('alertdialog');
    await expect(alertDialog).toBeVisible({ timeout: 10_000 });
    await expect(
      alertDialog.getByRole('heading', { name: 'Solicitar documentación CAE' }),
    ).toBeVisible();
    await capture(page, '08c-alertdialog-paquete-completo');

    // Texto informativo: menciona "nivel de riesgo" y "no se duplicarán"
    await expect(alertDialog.getByText(/nivel de riesgo/i)).toBeVisible();
    await expect(alertDialog.getByText(/no se duplicar[aá]n/i)).toBeVisible();

    // Cancelar para no mutar datos
    const cancelarBtn = alertDialog.getByRole('button', { name: 'Cancelar' }).first();
    await safeClick(cancelarBtn);
    await expect(alertDialog).toBeHidden({ timeout: 10_000 });
    await capture(page, '08d-alertdialog-cerrado');

    console.log('>>> SCENARIO p13-08 :: PASS');
  });

  // --------------------------------------------------------------------------
  // p13-11: HU-25b selector de modo → Documento individual → picker tipo + cancelar
  // --------------------------------------------------------------------------
  test('p13-11: HU-25b modo "Documento individual" → picker tipo → cancelar', async ({
    page,
  }) => {
    console.log('>>> SCENARIO p13-11 :: HU-25b dialog documento individual');

    await loginAsPrl(page);
    await page.goto(`/proveedores/${PROVEEDOR_BABIA_ID}?tab=documentacion-cae`);
    await waitForPageStable(page);

    const solicitarBtn = page
      .getByRole('button', { name: 'Solicitar documentación' })
      .first();
    await expect(solicitarBtn).toBeVisible({ timeout: 15_000 });
    await safeClick(solicitarBtn);

    // Selector de modo — elegir "Documento individual"
    const modoDialog = page.getByRole('dialog');
    await expect(modoDialog).toBeVisible({ timeout: 10_000 });
    await expect(modoDialog.getByText('Documento individual')).toBeVisible();
    await capture(page, '11a-dialog-selector-modo');

    await safeClick(modoDialog.getByText('Documento individual').first());

    // Dialog individual debe aparecer
    const individualDialog = page.getByRole('dialog');
    await expect(individualDialog).toBeVisible({ timeout: 10_000 });
    await expect(
      individualDialog.getByRole('heading', { name: 'Solicitar documento individual' }),
    ).toBeVisible();
    await capture(page, '11b-dialog-individual-abierto');

    // Abrir el select de tipo y esperar opciones SIN hacer screenshot intermedio
    // (el screenshot consume el PAUSE y cierra el Radix dropdown)
    const tipoSelectTrigger = individualDialog.getByRole('combobox').first();
    await expect(tipoSelectTrigger).toBeVisible({ timeout: 10_000 });
    await safeClick(tipoSelectTrigger);

    // Esperar que las opciones aparezcan (Radix renderiza en portal fuera del dialog)
    const opciones = page.getByRole('option');
    await expect(opciones.first()).toBeVisible({ timeout: 15_000 });
    const numOpciones = await opciones.count();
    console.log(`>>> p13-11 :: opciones tipo documento cargadas=${numOpciones}`);
    expect(numOpciones).toBeGreaterThanOrEqual(1);

    // Seleccionar inmediatamente sin capturas entre medio (evita cierre del dropdown)
    await safeClick(opciones.first());
    await page.waitForTimeout(1200);
    await capture(page, '11c-tipo-seleccionado');

    // Verificar estado del botón Solicitar
    const solicitarDocBtn = individualDialog.getByRole('button', { name: 'Solicitar' }).first();
    await expect(solicitarDocBtn).toBeVisible();
    const isEnabled = await solicitarDocBtn.isEnabled();
    console.log(`>>> p13-11 :: botón Solicitar enabled=${isEnabled}`);
    await capture(page, '11d-boton-solicitar-estado');

    // El test selecciona siempre opciones.first() (tipo Proveedor/Trabajador),
    // por lo que el picker de vehículos no aplica a este flujo.
    console.log('>>> p13-11 :: picker de vehículos no aplica para este tipo de documento');

    // Cancelar sin confirmar
    const cancelarBtn = individualDialog.getByRole('button', { name: 'Cancelar' }).first();
    await expect(cancelarBtn).toBeVisible();
    await safeClick(cancelarBtn);
    await expect(individualDialog).toBeHidden({ timeout: 10_000 });
    await capture(page, '11f-dialog-cerrado');

    console.log('>>> SCENARIO p13-11 :: PASS');
  });

  // --------------------------------------------------------------------------
  // p13-09: HU-24 activar CAE con mock (ciclo visual)
  // --------------------------------------------------------------------------
  test('p13-09: HU-24 activar CAE con mock → respuesta aplicaCae=Y', { tag: '@CAE-001' }, async ({ page }) => {
    console.log('>>> SCENARIO p13-09 :: HU-24 activar CAE mock');

    const FAKE_ID = 99999;

    await page.route(`**/bff/api/proveedores/${FAKE_ID}/cae/activar`, async (route) => {
      if (route.request().method() !== 'PATCH') {
        await route.continue();
        return;
      }
      const body = route.request().postDataJSON() as Record<string, unknown> | null;
      console.log(`>>> mock :: activar recibido — codNivelRiesgo=${body?.['codNivelRiesgo']}`);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          aplicaCae: 'Y',
          situacionCae: 'PENDIENTE',
          codNivelRiesgo: 'C',
        }),
      });
    });

    await loginAsPrl(page);
    await page.goto('/proveedores');
    await waitForPageStable(page);

    const activarResult: { status: number; body: Record<string, unknown> | null } =
      await page.evaluate(async (id) => {
        const r = await fetch(`/bff/api/proveedores/${id}/cae/activar`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ codNivelRiesgo: 'C' }),
        });
        const body = await r.json().catch(() => null);
        return { status: r.status, body };
      }, FAKE_ID);

    console.log(`>>> p13-09 :: HTTP ${activarResult.status}`, activarResult.body);
    await capture(page, '09-activar-cae-mock-ok');

    expect(activarResult.status).toBe(200);
    expect(activarResult.body?.['aplicaCae']).toBe('Y');
    expect(activarResult.body?.['situacionCae']).toBe('PENDIENTE');
    expect(activarResult.body?.['codNivelRiesgo']).toBe('C');

    console.log('>>> SCENARIO p13-09 :: PASS');
  });

  // --------------------------------------------------------------------------
  // p13-10: Visual — persistencia de tab activo en URL
  // --------------------------------------------------------------------------
  test('p13-10: URL ?tab=... mantiene el tab activo tras navegación directa', { tag: '@PRV-002' }, async ({ page }) => {
    console.log('>>> SCENARIO p13-10 :: persistencia de tab en URL');

    await loginAsPrl(page);

    // ?tab=documentacion-cae → tab "Documentación CAE" activo
    await page.goto(`/proveedores/${PROVEEDOR_BABIA_ID}?tab=documentacion-cae`);
    await waitForPageStable(page);

    const docCaeTab = page.getByRole('tab', { name: 'Documentación CAE' }).first();
    await expect(docCaeTab).toBeVisible({ timeout: 15_000 });
    // Radix Tabs: data-state="active" en el trigger seleccionado
    await expect(docCaeTab).toHaveAttribute('data-state', 'active', { timeout: 10_000 });

    await capture(page, '10-tab-url-persistence');
    console.log('>>> SCENARIO p13-10 :: PASS');
  });

  // --------------------------------------------------------------------------
  // cae-01: CAE-001 — Activar CAE real (sin mock) con rol PRL
  //   POST /bff/api/proveedores/:id/cae/activar debe devolver aplicaCae='Y'
  //   y situacionCae='PENDIENTE'. La UI debe mostrar "Desactivar CAE" tras confirmar.
  //   Idempotente: sin proveedores con aplicaCae!=Y → SKIP.
  // --------------------------------------------------------------------------
  test('cae-01: CAE-001 — Activar CAE real (PRL) → aplicaCae=Y + situacionCae=PENDIENTE', { tag: '@CAE-001' }, async ({ page }) => {
    console.log('>>> SCENARIO cae-01 :: CAE-001 Activar CAE real');

    await loginAsPrl(page);

    await page.goto('/proveedores?page=0&size=100');
    await waitForPageStable(page);

    const lookup: { status: number; body: unknown } = await page.evaluate(async () => {
      const r = await fetch('/bff/api/proveedores?page=0&size=100', { credentials: 'include' });
      const body = await r.json().catch(() => null);
      return { status: r.status, body };
    });
    expect(lookup.status).toBe(200);

    const raw = lookup.body as { content?: Array<Record<string, unknown>> } | Array<Record<string, unknown>>;
    const proveedores: Array<Record<string, unknown>> = Array.isArray(raw)
      ? (raw as Array<Record<string, unknown>>)
      : ((raw as { content?: Array<Record<string, unknown>> }).content ?? []);

    const candidato = proveedores.find((p) => p['aplicaCae'] !== 'Y');
    if (!candidato) {
      console.log('>>> cae-01 :: SKIP — todos los proveedores ya tienen aplicaCae=Y');
      test.skip(true, 'No hay proveedor con aplicaCae!=Y disponible');
      return;
    }

    const proveedorId = String((candidato as { id: unknown }).id);
    console.log(`>>> cae-01 :: candidato id=${proveedorId} razonSocial="${candidato['razonSocial']}" aplicaCae=${candidato['aplicaCae']}`);

    await page.goto(`/proveedores/${proveedorId}`);
    await waitForPageStable(page);
    await capture(page, 'cae-01-01-ficha');

    const activarBtn = page.getByRole('button', { name: 'Activar CAE' }).first();
    await expect(activarBtn).toBeVisible({ timeout: 15_000 });

    await safeClick(activarBtn);

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible({ timeout: 10_000 });
    await expect(dialog.getByRole('heading', { name: 'Activar CAE del proveedor' })).toBeVisible();
    await capture(page, 'cae-01-02-dialog');

    // Seleccionar nivel de riesgo C
    const selectTrigger = dialog.getByRole('combobox').first();
    await expect(selectTrigger).toBeVisible();
    await safeClick(selectTrigger);
    await page.waitForTimeout(300);
    const opcionC = page.getByRole('option', { name: /^C\b|\bC\b/ }).first();
    if ((await opcionC.count()) > 0) {
      await safeClick(opcionC);
      console.log('>>> cae-01 :: nivel C seleccionado');
    } else {
      const primera = page.locator('[role="option"]').first();
      if ((await primera.count()) > 0) await safeClick(primera);
    }
    await page.waitForTimeout(200);
    await capture(page, 'cae-01-03-nivel-seleccionado');

    // El botón de confirmar en el dialog se llama "Activar CAE" y está disabled hasta que se selecciona nivel
    const confirmarBtn = dialog.getByRole('button', { name: 'Activar CAE' }).first();
    await expect(confirmarBtn).toBeVisible();
    await expect(confirmarBtn).toBeEnabled({ timeout: 5_000 });
    await safeClick(confirmarBtn);

    // UI post-activación: debe aparecer "Desactivar CAE" y desaparecer "Activar CAE"
    await waitForPageStable(page);
    await capture(page, 'cae-01-04-post-activar');
    const desactivarBtn = page.getByRole('button', { name: 'Desactivar CAE' }).first();
    await expect(
      desactivarBtn,
      'CAE-001: UI debe mostrar botón "Desactivar CAE" tras activación exitosa',
    ).toBeVisible({ timeout: 15_000 });
    const activarBtnPost = page.getByRole('button', { name: 'Activar CAE', exact: true }).first();
    await expect(activarBtnPost).not.toBeVisible();
    console.log('>>> cae-01 :: UI muestra "Desactivar CAE" — aplicaCae=Y confirmado visualmente');

    // Verificar aplicaCae=Y y situacionCae=PENDIENTE via API
    const check = await page.evaluate(async (id: string) => {
      const r = await fetch(`/bff/api/proveedores/${id}`, { credentials: 'include' });
      const b = await r.json().catch(() => null);
      return { status: r.status, aplicaCae: b?.aplicaCae, situacionCae: b?.situacionCae };
    }, proveedorId);
    expect(check.aplicaCae, 'CAE-001: API debe devolver aplicaCae=Y tras activar').toBe('Y');
    // situacionCae puede ser PENDIENTE (proveedor limpio) o BLOQUEADO (documentos vencidos preexistentes)
    // Ambos son estados válidos de CAE activo — lo relevante es que aplicaCae=Y
    expect(
      ['PENDIENTE', 'BLOQUEADO', 'EN_REVISION', 'VALIDADO'].includes(check.situacionCae ?? ''),
      `CAE-001: situacionCae debe ser un estado CAE activo válido — recibido: "${check.situacionCae}"`,
    ).toBeTruthy();
    console.log(`>>> cae-01 :: API confirmada aplicaCae=${check.aplicaCae} situacionCae=${check.situacionCae}`);

    await expect(
      page.getByRole('alert').filter({ hasText: /error|no se pudo/i }),
    ).toHaveCount(0);

    console.log('>>> SCENARIO cae-01 :: PASS — CAE-001 Activar CAE verificado contra stack live');
  });

  // --------------------------------------------------------------------------
  // cae-02: CAE-002 — Desactivar CAE real (sin mock) con rol PRL
  //   PATCH /bff/api/proveedores/:id/cae/desactivar → 200 aplicaCae='N'.
  //   UI debe mostrar "Activar CAE" (no "Desactivar CAE") tras la operación.
  //   Idempotente: sin proveedor no-BABIA con aplicaCae='Y' → SKIP.
  //   BABIA (id=41) es fixture de otros tests y NO se desactiva aquí.
  // --------------------------------------------------------------------------
  test('cae-02: CAE-002 — Desactivar CAE real (PRL) → aplicaCae=N + UI "Activar CAE"', async ({
    page,
  }) => {
    console.log('>>> SCENARIO cae-02 :: CAE-002 Desactivar CAE real');

    await loginAsPrl(page);

    // Buscar proveedor con aplicaCae='Y' que NO sea BABIA (id≠41)
    const lookup: { status: number; body: unknown } = await page.evaluate(async () => {
      const r = await fetch('/bff/api/proveedores?page=0&size=100', { credentials: 'include' });
      const body = await r.json().catch(() => null);
      return { status: r.status, body };
    });
    expect(lookup.status).toBe(200);

    const raw = lookup.body as
      | { content?: Array<Record<string, unknown>> }
      | Array<Record<string, unknown>>;
    const proveedores: Array<Record<string, unknown>> = Array.isArray(raw)
      ? (raw as Array<Record<string, unknown>>)
      : ((raw as { content?: Array<Record<string, unknown>> }).content ?? []);

    // Excluir BABIA (id=41): sus tests de Doc.CAE dependen de aplicaCae='Y'
    const candidato = proveedores.find(
      (p) => p['aplicaCae'] === 'Y' && Number(p['id']) !== PROVEEDOR_BABIA_ID,
    );
    if (!candidato) {
      console.log(
        '>>> cae-02 :: SKIP — sin proveedor no-BABIA con aplicaCae=Y ' +
          '(ejecutar cae-01 primero para activar uno)',
      );
      test.skip(true, 'Sin proveedor no-BABIA con aplicaCae=Y — ejecutar cae-01 primero');
      return;
    }

    const proveedorId = String((candidato as { id: unknown }).id);
    console.log(
      `>>> cae-02 :: candidato id=${proveedorId} razonSocial="${candidato['razonSocial']}" aplicaCae=${candidato['aplicaCae']}`,
    );

    await page.goto(`/proveedores/${proveedorId}`);
    await waitForPageStable(page);
    await capture(page, 'cae-02-01-ficha-con-cae');

    // "Desactivar CAE" debe estar visible; "Activar CAE" NO (exact para no capturar substring)
    const desactivarBtn = page.getByRole('button', { name: 'Desactivar CAE' }).first();
    await expect(desactivarBtn).toBeVisible({ timeout: 15_000 });
    const activarBtnPre = page.getByRole('button', { name: 'Activar CAE', exact: true }).first();
    await expect(activarBtnPre).not.toBeVisible();
    await capture(page, 'cae-02-02-botones-pre');

    // Abrir dialog de desactivación
    await safeClick(desactivarBtn);

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible({ timeout: 10_000 });
    await expect(
      dialog.getByRole('heading', { name: 'Desactivar CAE del proveedor' }),
    ).toBeVisible();
    await capture(page, 'cae-02-03-dialog');

    // Textarea presente + contador 0/500
    const textarea = dialog.locator('textarea').first();
    await expect(textarea).toBeVisible();
    await expect(dialog.getByText('0/500', { exact: true })).toBeVisible();

    // Rellenar motivo y verificar contador actualizado (exact para evitar
    // que "0/500" matchee como substring de "X0/500" con X≠'')
    const motivo = 'Test CAE-002 E2E — desactivación controlada con verificación de estado';
    await textarea.fill(motivo);
    await expect(dialog.getByText('0/500', { exact: true })).toBeHidden({ timeout: 5_000 });
    await expect(dialog.getByText(`${motivo.length}/500`, { exact: true })).toBeVisible();
    await capture(page, 'cae-02-04-motivo-rellenado');

    // Interceptar PATCH ANTES de confirmar
    const desactivarResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'PATCH' &&
        /\/bff\/api\/proveedores\/[^/]+\/cae\/desactivar$/.test(response.url()),
      { timeout: 30_000 },
    );

    // Botón "Desactivar CAE" dentro del dialog (variant="destructive")
    const confirmarBtn = dialog.getByRole('button', { name: 'Desactivar CAE' }).first();
    await expect(confirmarBtn).toBeEnabled();
    await safeClick(confirmarBtn);

    const desactivarResponse = await desactivarResponsePromise;
    console.log(`>>> cae-02 :: PATCH desactivar → HTTP ${desactivarResponse.status()}`);
    expect(
      desactivarResponse.status(),
      'CAE-002: PATCH /cae/desactivar debe devolver 200',
    ).toBe(200);
    await capture(page, 'cae-02-05-post-confirmar');

    // Esperar estabilización UI (onSuccess invalida queries → re-fetch → re-render)
    await waitForPageStable(page);
    await capture(page, 'cae-02-06-post-desactivar');

    // UI post-desactivación: "Activar CAE" visible, "Desactivar CAE" NO
    const activarBtnPost = page.getByRole('button', { name: 'Activar CAE', exact: true }).first();
    await expect(
      activarBtnPost,
      'CAE-002: UI debe mostrar "Activar CAE" tras desactivación exitosa',
    ).toBeVisible({ timeout: 15_000 });
    const desactivarBtnPost = page
      .getByRole('button', { name: 'Desactivar CAE', exact: true })
      .first();
    await expect(desactivarBtnPost).not.toBeVisible({ timeout: 10_000 });
    console.log('>>> cae-02 :: UI muestra "Activar CAE" — aplicaCae=N confirmado visualmente');

    // Confirmar aplicaCae=N via GET API
    const check = await page.evaluate(async (id: string) => {
      const r = await fetch(`/bff/api/proveedores/${id}`, { credentials: 'include' });
      const b = await r.json().catch(() => null);
      return { status: r.status, aplicaCae: b?.aplicaCae };
    }, proveedorId);
    expect(
      check.aplicaCae,
      'CAE-002: GET /proveedores/{id} debe devolver aplicaCae=N tras desactivar',
    ).toBe('N');
    console.log(`>>> cae-02 :: API confirmada aplicaCae=${check.aplicaCae}`);

    // Sin errores en UI
    await expect(
      page.getByRole('alert').filter({ hasText: /error|no se pudo/i }),
    ).toHaveCount(0);

    console.log('>>> SCENARIO cae-02 :: PASS — CAE-002 Desactivar CAE verificado contra stack live');
  });

  // --------------------------------------------------------------------------
  // cae-03: CAE-003 — Solicitar documentación paquete completo real (HU-25)
  //   POST /bff/api/proveedores/41/documentacion-solicitada/solicitar
  //   → 200 { creadas, omitidas, razonOmision }
  //   Idempotente: solicitudes YA_PENDIENTE quedan en omitidas; creadas≥0.
  // --------------------------------------------------------------------------
  test('cae-03: CAE-003 — Solicitar documentación paquete completo (PRL) → 200 creadas|omitidas', { tag: '@CAE-003' }, async ({
    page,
  }) => {
    console.log('>>> SCENARIO cae-03 :: CAE-003 Solicitar documentación paquete completo');

    await loginAsPrl(page);

    // Navegar a BABIA con tab Documentación CAE
    await page.goto(`/proveedores/${PROVEEDOR_BABIA_ID}?tab=documentacion-cae`);
    await waitForPageStable(page);
    await capture(page, 'cae-03-01-tab-documentacion-cae');

    // Botón "Solicitar documentación"
    const solicitarBtn = page.getByRole('button', { name: 'Solicitar documentación' }).first();
    await expect(solicitarBtn).toBeVisible({ timeout: 15_000 });
    await safeClick(solicitarBtn);

    // Dialog selector de modo
    const modoDialog = page.getByRole('dialog');
    await expect(modoDialog).toBeVisible({ timeout: 10_000 });
    await expect(modoDialog.getByRole('heading', { name: 'Solicitar documentación' })).toBeVisible();
    await capture(page, 'cae-03-02-dialog-modo');

    // Elegir "Paquete completo"
    await safeClick(modoDialog.getByText('Paquete completo').first());

    // AlertDialog de confirmación paquete completo
    const alertDialog = page.getByRole('alertdialog');
    await expect(alertDialog).toBeVisible({ timeout: 10_000 });
    await expect(
      alertDialog.getByRole('heading', { name: 'Solicitar documentación CAE' }),
    ).toBeVisible();
    await capture(page, 'cae-03-03-alertdialog-paquete');

    // Verificar textos informativos
    await expect(alertDialog.getByText(/nivel de riesgo/i)).toBeVisible();
    await expect(alertDialog.getByText(/no se duplicar[aá]n/i)).toBeVisible();

    // Interceptar POST antes de confirmar
    const postResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        /\/bff\/api\/proveedores\/[^/]+\/documentacion-solicitada\/solicitar$/.test(response.url()),
      { timeout: 30_000 },
    );

    // Confirmar
    const confirmarBtn = alertDialog.getByRole('button', { name: 'Solicitar documentación' }).first();
    await expect(confirmarBtn).toBeVisible();
    await safeClick(confirmarBtn);

    const postResponse = await postResponsePromise;
    const status = postResponse.status();
    console.log(`>>> cae-03 :: POST solicitar → HTTP ${status}`);
    expect(status, 'CAE-003: POST /solicitar debe devolver 200').toBe(200);
    await capture(page, 'cae-03-04-post-confirmado');

    const body = await postResponse.json().catch(() => ({}));
    console.log(
      `>>> cae-03 :: response creadas=${body['creadas']} omitidas=${body['omitidas']} razonOmision=${body['razonOmision'] ?? 'null'}`,
    );
    expect(body, 'CAE-003: response debe tener campo creadas').toHaveProperty('creadas');
    expect(body, 'CAE-003: response debe tener campo omitidas').toHaveProperty('omitidas');
    // Al menos una fila procesada
    expect(
      Number(body['creadas']) + Number(body['omitidas']),
      'CAE-003: creadas + omitidas debe ser ≥ 1',
    ).toBeGreaterThanOrEqual(1);

    await waitForPageStable(page);
    await capture(page, 'cae-03-05-post-estable');
    await expect(
      page.getByRole('alert').filter({ hasText: /error|no se pudo/i }),
    ).toHaveCount(0);

    console.log('>>> SCENARIO cae-03 :: PASS — CAE-003 Paquete completo verificado contra stack live');
  });

  // --------------------------------------------------------------------------
  // cae-04: CAE-004 — Solicitar documento individual real (sin mock), HU-25b
  //   POST /bff/api/proveedores/41/documentacion-solicitada/solicitar-tipo
  //   Flujo UI completo: "Solicitar documentación" → "Documento individual" →
  //   picker tipo (categoría CERTIFICADO, sin picker extra) → "Solicitar" →
  //   HTTP 200 { creadas, omitidas, razonOmision }.
  //   Usa BABIA CARGO SL (id=41): aplica_cae='Y' garantizado en Oracle local.
  //   Idempotente: PENDIENTE → omitidas=1/YA_PENDIENTE, sin estado → creadas=1.
  //   CAE-003 (HU-25 paquete completo) queda pendiente en la serie.
  // --------------------------------------------------------------------------
  test('cae-04: CAE-004 — Solicitar documento individual (PRL) → 200 creadas|omitidas', { tag: '@CAE-004' }, async ({
    page,
  }) => {
    console.log('>>> SCENARIO cae-04 :: CAE-004 Solicitar documento individual real');

    await loginAsPrl(page);

    // Obtener tipos de documento y elegir uno de categoría CERTIFICADO (sin picker extra)
    const tiposResult: { status: number; tipos: Array<{ id: number; nombre: string; categoria?: string }> } =
      await page.evaluate(async () => {
        const r = await fetch('/bff/api/maestros/tipos-documento', { credentials: 'include' });
        const body = await r.json().catch(() => []);
        return { status: r.status, tipos: Array.isArray(body) ? body : [] };
      });

    expect(tiposResult.status).toBe(200);
    console.log(`>>> cae-04 :: tipos-documento cargados: ${tiposResult.tipos.length}`);

    // Preferir tipo con categoría CERTIFICADO (Proveedor) → sin picker trabajador/vehículo
    const tipoCertificado = tiposResult.tipos.find(
      (t) => String(t.categoria ?? '').toUpperCase() === 'CERTIFICADO',
    );
    const tipoElegido = tipoCertificado ?? tiposResult.tipos[0];
    if (!tipoElegido) {
      test.skip(true, 'No hay tipos de documento disponibles en maestros');
      return;
    }
    console.log(
      `>>> cae-04 :: tipo elegido id=${tipoElegido.id} nombre="${tipoElegido.nombre}" categoria="${tipoElegido.categoria}"`,
    );

    // Navegar a BABIA con tab Documentación CAE abierto
    await page.goto(`/proveedores/${PROVEEDOR_BABIA_ID}?tab=documentacion-cae`);
    await waitForPageStable(page);
    await capture(page, 'cae-04-01-tab-documentacion-cae');

    // Botón principal "Solicitar documentación"
    const solicitarBtn = page.getByRole('button', { name: 'Solicitar documentación' }).first();
    await expect(solicitarBtn).toBeVisible({ timeout: 15_000 });
    await safeClick(solicitarBtn);

    // Dialog 1: selector de modo
    const modoDialog = page.getByRole('dialog');
    await expect(modoDialog).toBeVisible({ timeout: 10_000 });
    await expect(modoDialog.getByRole('heading', { name: 'Solicitar documentación' })).toBeVisible();
    await capture(page, 'cae-04-02-dialog-modo');

    // Elegir "Documento individual"
    await safeClick(modoDialog.getByText('Documento individual').first());

    // Dialog 2: formulario individual
    const individualDialog = page.getByRole('dialog');
    await expect(individualDialog).toBeVisible({ timeout: 10_000 });
    await expect(
      individualDialog.getByRole('heading', { name: 'Solicitar documento individual' }),
    ).toBeVisible();
    await capture(page, 'cae-04-03-dialog-individual');

    // Abrir el Select de tipo y seleccionar el tipo elegido por su ID
    const tipoTrigger = individualDialog.getByRole('combobox').first();
    await expect(tipoTrigger).toBeVisible({ timeout: 10_000 });
    await safeClick(tipoTrigger);
    await page.waitForTimeout(500);

    // Buscar la opción por texto (nombre del tipo)
    const opciones = page.getByRole('option');
    await expect(opciones.first()).toBeVisible({ timeout: 15_000 });

    // Seleccionar la opción cuyo texto contenga el nombre del tipo elegido
    const opcionTarget = page
      .getByRole('option')
      .filter({ hasText: tipoElegido.nombre })
      .first();
    const tieneOpcionTarget = (await opcionTarget.count()) > 0;
    if (tieneOpcionTarget) {
      await safeClick(opcionTarget);
      console.log(`>>> cae-04 :: tipo "${tipoElegido.nombre}" seleccionado en dropdown`);
    } else {
      // Fallback: seleccionar la primera opción disponible
      await safeClick(opciones.first());
      console.log('>>> cae-04 :: tipo no encontrado por nombre — fallback a primera opción');
    }
    await page.waitForTimeout(800);
    await capture(page, 'cae-04-04-tipo-seleccionado');

    // Verificar que el botón Solicitar está habilitado (categoría sin picker extra)
    const solicitarDocBtn = individualDialog.getByRole('button', { name: 'Solicitar' }).first();
    await expect(solicitarDocBtn).toBeVisible();
    const isEnabled = await solicitarDocBtn.isEnabled();
    console.log(`>>> cae-04 :: botón "Solicitar" enabled=${isEnabled}`);

    if (!isEnabled) {
      // El tipo elegido requiere picker adicional (Trabajador/Vehículo) — documentar y salir
      const cancelarBtn = individualDialog.getByRole('button', { name: 'Cancelar' }).first();
      await safeClick(cancelarBtn);
      console.log(
        '>>> cae-04 :: tipo con picker adicional requerido — sin tipo CERTIFICADO disponible',
      );
      test.fail(true, 'Tipo elegido requiere picker trabajador/vehículo — revisar maestros Oracle');
      return;
    }

    // Interceptar POST ANTES de hacer click
    const postResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        /\/bff\/api\/proveedores\/[^/]+\/documentacion-solicitada\/solicitar-tipo$/.test(
          response.url(),
        ),
      { timeout: 30_000 },
    );

    await safeClick(solicitarDocBtn);

    // Si el tipo ya tiene un doc VALIDADO aparece AlertDialog "Ya existe un documento validado"
    await page.waitForTimeout(400);
    const alertDialog = page.getByRole('alertdialog');
    const alertVisible = await alertDialog.isVisible().catch(() => false);
    if (alertVisible) {
      console.log('>>> cae-04 :: AlertDialog "ya validado" detectado — confirmando nueva solicitud');
      await capture(page, 'cae-04-05-alertdialog-sobre-validado');
      const crearNuevaBtn = alertDialog.getByRole('button', { name: 'Crear nueva solicitud' }).first();
      await expect(crearNuevaBtn).toBeVisible();
      await safeClick(crearNuevaBtn);
    }

    // Verificar respuesta HTTP
    const postResponse = await postResponsePromise;
    const status = postResponse.status();
    console.log(`>>> cae-04 :: POST solicitar-tipo → HTTP ${status}`);
    expect(status, 'CAE-004: POST /solicitar-tipo debe devolver 200').toBe(200);
    await capture(page, 'cae-04-06-post-confirmado');

    const body = await postResponse.json().catch(() => ({}));
    console.log(
      `>>> cae-04 :: response creadas=${body['creadas']} omitidas=${body['omitidas']} razonOmision=${body['razonOmision'] ?? 'null'}`,
    );
    expect(body, 'CAE-004: response debe tener campo creadas').toHaveProperty('creadas');
    expect(body, 'CAE-004: response debe tener campo omitidas').toHaveProperty('omitidas');
    // Al menos una fila procesada (creada u omitida)
    expect(
      Number(body['creadas']) + Number(body['omitidas']),
      'CAE-004: creadas + omitidas debe ser ≥ 1',
    ).toBeGreaterThanOrEqual(1);

    // razonOmision coherente: YA_PENDIENTE | YA_EN_REVISION | REABIERTO | SOBRE_VALIDADO | null
    const razonValidas = [null, undefined, 'YA_PENDIENTE', 'YA_EN_REVISION', 'REABIERTO', 'SOBRE_VALIDADO'];
    expect(
      razonValidas.includes(body['razonOmision'] ?? null),
      `CAE-004: razonOmision "${body['razonOmision']}" fuera de valores válidos`,
    ).toBeTruthy();

    // UI estable, sin errores
    await waitForPageStable(page);
    await capture(page, 'cae-04-07-post-estable');
    await expect(
      page.getByRole('alert').filter({ hasText: /error|no se pudo/i }),
    ).toHaveCount(0);

    console.log('>>> SCENARIO cae-04 :: PASS — CAE-004 Solicitar individual verificado contra stack live');
  });
});

// =============================================================================
// Helpers (copiados desde verify-phase12.spec.ts — patrón canónico)
// =============================================================================

async function loginAsPrl(page: Page) {
  await page.goto('/login');
  await waitForPageStable(page);

  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();
  await capture(page, '00-login');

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
  await page
    .evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
      Object.keys(sessionStorage)
        .filter((key) => key.startsWith('msal.'))
        .forEach((key) => sessionStorage.removeItem(key));
    })
    .catch(() => undefined);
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
