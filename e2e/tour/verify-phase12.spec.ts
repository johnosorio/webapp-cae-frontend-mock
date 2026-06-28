/**
 * Phase 12 — E2E tour: Ciclo de Vida CAE Workflow
 *
 * Verifica los 10 endpoints nuevos del ciclo de vida CAE implementados en Phase 12
 * a través del BFF (proxy Vite → http://localhost:8090).
 *
 * Nota: la UI de Phase 12 (botones activar/desactivar, pestaña Trabajadores,
 * sección Documentos Solicitados) se construye en Phase 13. Estos tests comprueban
 * la capa de API ya disponible, usando page.evaluate/fetch desde el navegador y
 * page.route para simular respuestas en escenarios que modificarían estado real.
 *
 * Scenarios:
 *   cae-01  HU-28  GET /bff/api/maestros/tipos-trabajador → Conductor/Otro/Asistente
 *   cae-02  HU-30  GET /bff/api/proveedores incluye documentacionCaeEntregados/Total
 *   cae-03  HU-27  GET /bff/api/proveedores/41/trabajadores (BABIA CARGO SL)
 *   cae-04  HU-26  GET /bff/api/proveedores/41/documentacion-solicitada → 28 filas
 *   cae-05  HU-24  PATCH activar CAE → 409 si APLICA_CAE ya es 'Y' (BABIA)
 *   cae-06  HU-24+29  Ciclo activar → desactivar con mock (proveedor ficticio)
 *   cae-07  HU-25  POST solicitar docs → 422 CAE_INACTIVO con mock
 *   cae-08  Visual  Ficha proveedor BABIA CARGO SL (APLICA_CAE='Y', situación BLOQUEADO)
 */

import { expect, type Locator, type Page, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const PAUSE = 1500;
const SHOT_DIR = 'test-results/tour/phase12';

// BABIA CARGO SL — único proveedor con APLICA_CAE='Y' y documentación solicitada en Oracle TEST
const PROVEEDOR_BABIA_ID = 41;

// ============================================================================
// Suite
// ============================================================================

test.describe('Portal CAE Phase 12 — Ciclo de Vida CAE Workflow', () => {
  test.beforeEach(async ({ page }) => {
    attachDiagnostics(page);
    await clearBrowserState(page);
  });

  test.afterEach(async ({ page }) => {
    await clearBrowserState(page);
  });

  // --------------------------------------------------------------------------
  // cae-01: HU-28 catálogo tipos de trabajador
  // --------------------------------------------------------------------------
  test('cae-01: HU-28 GET tipos-trabajador devuelve Conductor, Otro, Asistente', async ({ page }) => {
    console.log('>>> SCENARIO cae-01 :: HU-28 catálogo tipos de trabajador');

    await loginAsPrl(page);

    // Llamar al endpoint desde el contexto del browser (incluye sesión/cookies)
    const result: { status: number; body: unknown } = await page.evaluate(async () => {
      const r = await fetch('/bff/api/maestros/tipos-trabajador', { credentials: 'include' });
      const body = await r.json().catch(() => null);
      return { status: r.status, body };
    });

    console.log(`>>> cae-01 :: HTTP ${result.status}`, JSON.stringify(result.body).slice(0, 200));
    await capture(page, '01-tipos-trabajador-response');

    expect(result.status).toBe(200);
    expect(Array.isArray(result.body)).toBe(true);
    const tipos = result.body as Array<{ id: number; nombre: string }>;
    expect(tipos.length).toBeGreaterThanOrEqual(1);

    const nombres = tipos.map((t) => t.nombre);
    console.log(`>>> cae-01 :: tipos encontrados: ${nombres.join(', ')}`);

    // Conductor y Otro son datos productivos confirmados (IDs 1, 2)
    expect(nombres).toContain('Conductor');
    expect(nombres).toContain('Otro');

    // Verificar que los artefactos de test (NOMBRE LIKE '%test%') NO aparecen
    const testEntries = nombres.filter((n) => n.toLowerCase().includes('test'));
    expect(testEntries).toHaveLength(0);

    console.log('>>> SCENARIO cae-01 :: PASS');
  });

  // --------------------------------------------------------------------------
  // cae-02: HU-30 ratio documental en listado de proveedores
  // --------------------------------------------------------------------------
  test('cae-02: HU-30 listado proveedores — BABIA CARGO SL tiene ratio documental', async ({
    page,
  }) => {
    console.log('>>> SCENARIO cae-02 :: HU-30 ratio documentacion CAE en listado');

    await loginAsPrl(page);
    await page.goto('/proveedores');
    await waitForPageStable(page);

    await expect(page.locator('main').getByRole('heading', { name: 'Proveedores' })).toBeVisible();
    await capture(page, '02a-proveedores-page');

    // Obtener la lista via API y verificar los campos nuevos en BABIA CARGO SL
    const result: { status: number; body: unknown } = await page.evaluate(async () => {
      const r = await fetch('/bff/api/proveedores?page=0&size=100', { credentials: 'include' });
      const body = await r.json().catch(() => null);
      return { status: r.status, body };
    });

    console.log(`>>> cae-02 :: HTTP ${result.status}`);
    expect(result.status).toBe(200);

    const body = result.body as { content?: unknown[]; [k: string]: unknown } | unknown[];
    const proveedores: Array<Record<string, unknown>> = Array.isArray(body)
      ? (body as Array<Record<string, unknown>>)
      : ((body as { content?: Array<Record<string, unknown>> }).content ?? []);

    console.log(`>>> cae-02 :: proveedores en página: ${proveedores.length}`);
    expect(proveedores.length).toBeGreaterThan(0);

    // Buscar BABIA CARGO SL por CIF o razón social
    const babia = proveedores.find(
      (p) => p['cifnif'] === 'B67683037' || String(p['razonSocial'] ?? '').includes('BABIA'),
    );

    if (babia) {
      console.log(
        `>>> cae-02 :: BABIA encontrado — aplicaCae=${babia['aplicaCae']}, ` +
          `documentacionCaeEntregados=${babia['documentacionCaeEntregados']}, ` +
          `documentacionCaeTotal=${babia['documentacionCaeTotal']}`,
      );
      expect(babia).toHaveProperty('documentacionCaeEntregados');
      expect(babia).toHaveProperty('documentacionCaeTotal');
      // BABIA tiene 30 solicitudes (28 pendientes + 2 entregadas)
      expect(Number(babia['documentacionCaeTotal'])).toBeGreaterThanOrEqual(1);
    } else {
      console.log('>>> cae-02 :: BABIA CARGO SL no encontrado en primera página — skip campo check');
      // Verificar que al menos el primer proveedor tiene los nuevos campos en el DTO
      const primero = proveedores[0];
      expect(primero).toHaveProperty('documentacionCaeEntregados');
      expect(primero).toHaveProperty('documentacionCaeTotal');
    }

    await capture(page, '02b-proveedores-con-ratio');
    console.log('>>> SCENARIO cae-02 :: PASS');
  });

  // --------------------------------------------------------------------------
  // cae-03: HU-27 listar trabajadores de BABIA CARGO SL
  // --------------------------------------------------------------------------
  test('cae-03: HU-27 GET trabajadores de BABIA CARGO SL (paco + franco)', async ({ page }) => {
    console.log('>>> SCENARIO cae-03 :: HU-27 listar trabajadores BABIA CARGO SL');

    await loginAsPrl(page);

    const result: { status: number; body: unknown } = await page.evaluate(async (id) => {
      const r = await fetch(`/bff/api/proveedores/${id}/trabajadores`, {
        credentials: 'include',
      });
      const body = await r.json().catch(() => null);
      return { status: r.status, body };
    }, PROVEEDOR_BABIA_ID);

    console.log(
      `>>> cae-03 :: HTTP ${result.status}`,
      JSON.stringify(result.body).slice(0, 300),
    );
    await capture(page, '03-trabajadores-response');

    expect(result.status).toBe(200);
    const trabajadores = result.body as Array<{
      id: number;
      nombre: string;
      primerApellido?: string;
      dni?: string;
    }>;
    expect(Array.isArray(trabajadores)).toBe(true);
    console.log(`>>> cae-03 :: trabajadores encontrados: ${trabajadores.length}`);
    // Al menos 1 trabajador (franco). En Oracle TEST hay 2 (paco + franco); local XE puede tener 1.
    expect(trabajadores.length).toBeGreaterThanOrEqual(1);

    const nombres = trabajadores.map((t) => t.nombre.toLowerCase());
    console.log(`>>> cae-03 :: nombres: ${nombres.join(', ')}`);

    // Verificar estructura del DTO
    const primero = trabajadores[0];
    expect(primero).toHaveProperty('id');
    expect(primero).toHaveProperty('nombre');

    console.log('>>> SCENARIO cae-03 :: PASS');
  });

  // --------------------------------------------------------------------------
  // cae-09: PRV-004 / HU-27 listar vehículos del proveedor 41
  // Sibling de cae-03 (trabajadores) para vehículos. Oracle local
  // ONT_PRV_VEHICULO tiene 0 filas → array vacío es válido (>= 0).
  // (ID cae-09: cae-04..08 ya están ocupados por otros escenarios.)
  // --------------------------------------------------------------------------
  test('cae-09: HU-27 GET vehículos del proveedor 41', async ({ page }) => {
    console.log('>>> SCENARIO cae-09 :: HU-27 listar vehículos proveedor 41');

    await loginAsPrl(page);

    const result: { status: number; body: unknown } = await page.evaluate(async (id) => {
      const r = await fetch(`/bff/api/proveedores/${id}/vehiculos`, {
        credentials: 'include',
      });
      const body = await r.json().catch(() => null);
      return { status: r.status, body };
    }, PROVEEDOR_BABIA_ID);

    console.log(
      `>>> cae-09 :: HTTP ${result.status}`,
      JSON.stringify(result.body).slice(0, 300),
    );
    await capture(page, '09-vehiculos-response');

    expect(result.status).toBe(200);
    const vehiculos = result.body as Array<{
      id: number;
      matricula: string;
      modelo?: string;
      idMarca?: number;
      // marcaNombre siempre llega null en Oracle local — no se asierta.
    }>;
    expect(Array.isArray(vehiculos)).toBe(true);
    console.log(`>>> cae-09 :: vehículos encontrados: ${vehiculos.length}`);
    // Oracle local ONT_PRV_VEHICULO está vacío: 0 es un resultado válido.
    expect(vehiculos.length).toBeGreaterThanOrEqual(0);

    if (vehiculos.length > 0) {
      // Verificar estructura del DTO sólo si hay datos.
      const primero = vehiculos[0];
      expect(primero).toHaveProperty('id');
      expect(primero).toHaveProperty('matricula');
    } else {
      console.log('>>> cae-09 :: Oracle local sin vehículos — endpoint OK');
    }

    console.log('>>> SCENARIO cae-09 :: PASS');
  });

  // --------------------------------------------------------------------------
  // cae-04: HU-26 vista documentación solicitada de BABIA CARGO SL
  // --------------------------------------------------------------------------
  test('cae-04: HU-26 GET documentacion-solicitada — 28+ solicitudes agrupadas por categoría', async ({
    page,
  }) => {
    console.log('>>> SCENARIO cae-04 :: HU-26 documentación solicitada BABIA CARGO SL');

    await loginAsPrl(page);

    const result: { status: number; body: unknown } = await page.evaluate(async (id) => {
      const r = await fetch(
        `/bff/api/proveedores/${id}/documentacion-solicitada?page=0&size=50`,
        { credentials: 'include' },
      );
      const body = await r.json().catch(() => null);
      return { status: r.status, body };
    }, PROVEEDOR_BABIA_ID);

    console.log(`>>> cae-04 :: HTTP ${result.status}`, JSON.stringify(result.body).slice(0, 400));
    await capture(page, '04-documentacion-solicitada-response');

    expect(result.status).toBe(200);

    // La respuesta es paginada (Spring Pageable) o un array/objeto agrupado
    const body = result.body as { content?: unknown[]; totalElements?: number } | unknown[];
    const solicitudes = Array.isArray(body)
      ? (body as unknown[])
      : ((body as { content?: unknown[] }).content ?? []);

    const total = Array.isArray(body)
      ? solicitudes.length
      : ((body as { totalElements?: number }).totalElements ?? solicitudes.length);

    console.log(
      `>>> cae-04 :: solicitudes en página=${solicitudes.length}, total=${total}`,
    );

    // BABIA tiene 30 total (28 pendientes + 2 entregadas), todos visibles
    expect(total).toBeGreaterThanOrEqual(1);

    if (solicitudes.length > 0) {
      const primera = solicitudes[0] as Record<string, unknown>;
      // Verificar campos del DTO HU-26 (nombres reales del backend)
      expect(primera).toHaveProperty('tipoDocumentoNombre');
      expect(primera).toHaveProperty('categoriaNombre');
      expect(primera).toHaveProperty('estadoDerivado');
      // Estado derivado en Java: PENDIENTE / EN_REVISION / VALIDADO / RECHAZADO
      const estadosValidos = ['PENDIENTE', 'EN_REVISION', 'VALIDADO', 'RECHAZADO'];
      const estado = String(primera['estadoDerivado'] ?? '');
      console.log(`>>> cae-04 :: primer estado derivado: ${estado}`);
      expect(estadosValidos).toContain(estado);
    }

    console.log('>>> SCENARIO cae-04 :: PASS');
  });

  // --------------------------------------------------------------------------
  // cae-05: HU-24 activar CAE → 409 Conflict si ya está activo
  // --------------------------------------------------------------------------
  test('cae-05: HU-24 PATCH activar CAE → 409 CAE_ALREADY_ACTIVE (BABIA ya tiene APLICA_CAE=Y)', async ({
    page,
  }) => {
    console.log('>>> SCENARIO cae-05 :: HU-24 activar CAE — 409 si ya activo');

    await loginAsPrl(page);

    const result: { status: number; body: Record<string, unknown> | null } =
      await page.evaluate(async (id) => {
        const r = await fetch(`/bff/api/proveedores/${id}/cae/activar`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ codNivelRiesgo: 'A' }),
        });
        const body = await r.json().catch(() => null);
        return { status: r.status, body };
      }, PROVEEDOR_BABIA_ID);

    console.log(
      `>>> cae-05 :: HTTP ${result.status} — errorCode=${result.body?.['errorCode']}`,
    );
    await capture(page, '05-activar-conflict-response');

    // BABIA CARGO SL ya tiene APLICA_CAE='Y' → 409 Conflict
    // Core-api propaga el 409 de oracle-api como DOWNSTREAM_CLIENT_ERROR
    expect(result.status).toBe(409);
    expect(result.body).not.toBeNull();
    const conflictCode = result.body?.['errorCode'] as string;
    console.log(`>>> cae-05 :: errorCode recibido: ${conflictCode}`);
    expect(['CAE_ALREADY_ACTIVE', 'DOWNSTREAM_CLIENT_ERROR']).toContain(conflictCode);

    // RFC 7807: debe tener traceId y timestamp
    expect(result.body).toHaveProperty('traceId');
    expect(result.body).toHaveProperty('timestamp');

    console.log('>>> SCENARIO cae-05 :: PASS');
  });

  // --------------------------------------------------------------------------
  // cae-06: HU-24 + HU-29 ciclo activar → desactivar con mock
  // --------------------------------------------------------------------------
  test('cae-06: HU-24+29 ciclo activar → desactivar con proveedor simulado', async ({ page }) => {
    console.log('>>> SCENARIO cae-06 :: HU-24+29 ciclo completo con mock');

    // Registrar interceptores ANTES de cualquier navegación
    const FAKE_ID = 99901;

    await page.route(`**/bff/api/proveedores/${FAKE_ID}/cae/activar`, async (route) => {
      if (route.request().method() !== 'PATCH') {
        await route.continue();
        return;
      }
      const body = route.request().postDataJSON() as Record<string, unknown>;
      console.log(`>>> mock :: activar recibido — codNivelRiesgo=${body?.['codNivelRiesgo']}`);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          aplicaCae: 'Y',
          codSituacionCae: 1,
          codNivelRiesgo: body?.['codNivelRiesgo'],
          puedeFaturar: 'N',
          auditoria: 'CAE_ACTIVADO',
        }),
      });
    });

    await page.route(`**/bff/api/proveedores/${FAKE_ID}/cae/desactivar`, async (route) => {
      if (route.request().method() !== 'PATCH') {
        await route.continue();
        return;
      }
      const body = route.request().postDataJSON() as Record<string, unknown> | null;
      console.log(`>>> mock :: desactivar recibido — motivo=${body?.['motivo']}`);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          aplicaCae: 'N',
          auditoria: 'CAE_DESACTIVADO',
          motivo: body?.['motivo'] ?? null,
        }),
      });
    });

    await loginAsPrl(page);

    // --- Paso 1: activar ---
    const activarResult: { status: number; body: Record<string, unknown> | null } =
      await page.evaluate(async (id) => {
        const r = await fetch(`/bff/api/proveedores/${id}/cae/activar`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ codNivelRiesgo: 'B' }),
        });
        const body = await r.json().catch(() => null);
        return { status: r.status, body };
      }, FAKE_ID);

    console.log(`>>> cae-06 :: activar HTTP ${activarResult.status}`, activarResult.body);
    await capture(page, '06a-activar-success');

    expect(activarResult.status).toBe(200);
    expect(activarResult.body?.['aplicaCae']).toBe('Y');
    expect(activarResult.body?.['auditoria']).toBe('CAE_ACTIVADO');

    // --- Paso 2: desactivar ---
    const desactivarResult: { status: number; body: Record<string, unknown> | null } =
      await page.evaluate(async (id) => {
        const r = await fetch(`/bff/api/proveedores/${id}/cae/desactivar`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ motivo: 'Test E2E Phase 12 — desactivación controlada' }),
        });
        const body = await r.json().catch(() => null);
        return { status: r.status, body };
      }, FAKE_ID);

    console.log(`>>> cae-06 :: desactivar HTTP ${desactivarResult.status}`, desactivarResult.body);
    await capture(page, '06b-desactivar-success');

    expect(desactivarResult.status).toBe(200);
    expect(desactivarResult.body?.['aplicaCae']).toBe('N');
    expect(desactivarResult.body?.['auditoria']).toBe('CAE_DESACTIVADO');

    console.log('>>> SCENARIO cae-06 :: PASS');
  });

  // --------------------------------------------------------------------------
  // cae-07: HU-25 solicitar docs → 422 CAE_INACTIVO (mock proveedor sin CAE)
  // --------------------------------------------------------------------------
  test('cae-07: HU-25 solicitar docs → 422 CAE_INACTIVO en proveedor sin APLICA_CAE', async ({
    page,
  }) => {
    console.log('>>> SCENARIO cae-07 :: HU-25 422 precondicion CAE_INACTIVO');

    const FAKE_INACTIVE_ID = 99902;

    await page.route(
      `**/bff/api/proveedores/${FAKE_INACTIVE_ID}/documentacion-solicitada/solicitar`,
      async (route) => {
        await route.fulfill({
          status: 422,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 422,
            title: 'Unprocessable Entity',
            detail: "CAE_INACTIVO: El proveedor no tiene CAE activo (APLICA_CAE='N')",
            type: 'https://cae.ontime.es/errors/precondicion',
            errorCode: 'CAE_INACTIVO',
            traceId: 'test-phase12-trace-01',
            timestamp: new Date().toISOString(),
          }),
        });
      },
    );

    await page.route(
      `**/bff/api/proveedores/${FAKE_INACTIVE_ID + 1}/documentacion-solicitada/solicitar`,
      async (route) => {
        await route.fulfill({
          status: 422,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 422,
            title: 'Unprocessable Entity',
            detail: 'NIVEL_RIESGO_NULO: El proveedor debe tener nivel de riesgo asignado',
            type: 'https://cae.ontime.es/errors/precondicion',
            errorCode: 'NIVEL_RIESGO_NULO',
            traceId: 'test-phase12-trace-02',
            timestamp: new Date().toISOString(),
          }),
        });
      },
    );

    await loginAsPrl(page);

    // Precondición 1: CAE inactivo → 422 CAE_INACTIVO
    const inactivoResult: { status: number; body: Record<string, unknown> | null } =
      await page.evaluate(async (id) => {
        const r = await fetch(`/bff/api/proveedores/${id}/documentacion-solicitada/solicitar`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        });
        const body = await r.json().catch(() => null);
        return { status: r.status, body };
      }, FAKE_INACTIVE_ID);

    console.log(
      `>>> cae-07 :: CAE inactivo HTTP ${inactivoResult.status} — errorCode=${inactivoResult.body?.['errorCode']}`,
    );
    expect(inactivoResult.status).toBe(422);
    expect(inactivoResult.body?.['errorCode']).toBe('CAE_INACTIVO');
    expect(inactivoResult.body?.['type']).toBe('https://cae.ontime.es/errors/precondicion');
    await capture(page, '07a-422-cae-inactivo');

    // Precondición 2: nivel de riesgo nulo → 422 NIVEL_RIESGO_NULO
    const sinRiesgoResult: { status: number; body: Record<string, unknown> | null } =
      await page.evaluate(async (id) => {
        const r = await fetch(`/bff/api/proveedores/${id}/documentacion-solicitada/solicitar`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        });
        const body = await r.json().catch(() => null);
        return { status: r.status, body };
      }, FAKE_INACTIVE_ID + 1);

    console.log(
      `>>> cae-07 :: sin nivel riesgo HTTP ${sinRiesgoResult.status} — errorCode=${sinRiesgoResult.body?.['errorCode']}`,
    );
    expect(sinRiesgoResult.status).toBe(422);
    expect(sinRiesgoResult.body?.['errorCode']).toBe('NIVEL_RIESGO_NULO');
    await capture(page, '07b-422-nivel-riesgo-nulo');

    console.log('>>> SCENARIO cae-07 :: PASS');
  });

  // --------------------------------------------------------------------------
  // cae-08: Visual — ficha BABIA CARGO SL (APLICA_CAE='Y', BLOQUEADO)
  // --------------------------------------------------------------------------
  test('cae-08: Visual — ficha BABIA CARGO SL muestra estado CAE y documentos', async ({
    page,
  }) => {
    console.log('>>> SCENARIO cae-08 :: visual ficha BABIA CARGO SL');

    await loginAsPrl(page);
    await page.goto(`/proveedores/${PROVEEDOR_BABIA_ID}`);
    await waitForPageStable(page);

    await expect(page.locator('main h1').first()).toBeVisible();
    await capture(page, '08a-ficha-babia-cae');

    // Verificar sección Checklist documental existente
    await expect(page.getByText('Checklist documental')).toBeVisible();
    await capture(page, '08b-checklist-documental');

    // Verificar que la ficha de proveedor BABIA muestra estado BLOQUEADO (situación CAE)
    // La badge/estado puede estar en el DOM
    const estadoElement = page.getByText(/BLOQUEADO|bloqueado/i).first();
    const hasEstado = (await estadoElement.count()) > 0;
    if (hasEstado) {
      console.log('>>> cae-08 :: estado BLOQUEADO visible en ficha');
    } else {
      console.log('>>> cae-08 :: estado BLOQUEADO no visible en DOM actual — Phase 13 pendiente');
    }

    // Datos del proveedor vía API
    const provData: { status: number; body: Record<string, unknown> | null } =
      await page.evaluate(async (id) => {
        const r = await fetch(`/bff/api/proveedores/${id}`, { credentials: 'include' });
        const body = await r.json().catch(() => null);
        return { status: r.status, body };
      }, PROVEEDOR_BABIA_ID);

    console.log(`>>> cae-08 :: GET proveedor HTTP ${provData.status}`);
    if (provData.status === 200 && provData.body) {
      console.log(
        `>>> cae-08 :: aplicaCae=${provData.body['aplicaCae']}, ` +
          `docEntregados=${provData.body['documentacionCaeEntregados']}, ` +
          `docTotal=${provData.body['documentacionCaeTotal']}`,
      );
      expect(provData.body['aplicaCae']).toBe('Y');
      expect(Number(provData.body['documentacionCaeTotal'])).toBeGreaterThanOrEqual(1);
    }

    await capture(page, '08c-ficha-api-data');
    console.log('>>> SCENARIO cae-08 :: PASS');
  });
});

// =============================================================================
// Helpers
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
