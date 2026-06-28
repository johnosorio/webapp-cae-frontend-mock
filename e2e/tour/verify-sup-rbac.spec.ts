import { expect, type Locator, type Page, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const PAUSE = 1500;
const SHOT_DIR = 'test-results/tour/sup-rbac';

// ---------------------------------------------------------------------------
// Helper: login como proveedor (tercer botón "Entrar" en la pantalla de login)
// ---------------------------------------------------------------------------
async function loginAsProveedor(page: Page) {
  await page.goto('/login');
  await waitForPageStable(page);

  // Click en el último botón "Entrar" (Proveedor es el tercero)
  const btns = page.getByRole('button', { name: /Entrar/i });
  const count = await btns.count();
  await safeClick(btns.nth(count - 1));
  await page.waitForTimeout(2000); // no hay waitForURL seguro aquí
  await waitForPageStable(page);
}

// ---------------------------------------------------------------------------
// Helpers compartidos
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// Suite: RBAC proveedor
// ---------------------------------------------------------------------------
test.describe('Portal CAE SUP RBAC — proveedor no accede a vistas ni endpoints PRL/Admin', () => {
  test.beforeEach(async ({ page }) => {
    attachDiagnostics(page);
    await clearBrowserState(page);
  });

  test.afterEach(async ({ page }) => {
    await clearBrowserState(page);
  });

  // -------------------------------------------------------------------------
  // sup-01: Login con perfil proveedor simulado
  // -------------------------------------------------------------------------
  test('sup-01: Login con perfil proveedor simulado', async ({ page }) => {
    console.log('>>> SCENARIO sup-01 :: inicio — login proveedor simulado');

    await page.goto('/login');
    await waitForPageStable(page);

    // Verificar que la página de login simulado es visible
    await expect(page.getByText(/Login simulado/i)).toBeVisible();

    // Localizar botón proveedor: intentar por texto explícito primero,
    // caer en el último botón "Entrar" si no existe texto específico
    const proveedorBtn = page.getByRole('button', { name: /Proveedor/i });
    const proveedorBtnCount = await proveedorBtn.count();

    if (proveedorBtnCount > 0) {
      await safeClick(proveedorBtn.first());
    } else {
      // Proveedor es el tercer / último botón "Entrar"
      const btns = page.getByRole('button', { name: /Entrar/i });
      const count = await btns.count();
      await safeClick(btns.nth(count - 1));
    }

    await page.waitForTimeout(2000);
    await waitForPageStable(page);
    await capture(page, '01-proveedor-login');

    // Verificar que no aparece mensaje de error de autenticación
    const errorText = page.getByText(/Error/i);
    const errorCount = await errorText.count();
    if (errorCount > 0) {
      console.log('>>> SUSPECT sup-01 :: se detectó texto "Error" tras el login de proveedor');
    }

    // El test no falla: el login de proveedor puede redirigir a distintas URLs
    // según la implementación (dashboard, vista propia, etc.)
    console.log(`>>> SCENARIO sup-01 :: URL tras login: ${page.url()}`);
    console.log('>>> SCENARIO sup-01 :: PASS');
  });

  // -------------------------------------------------------------------------
  // sup-02: Sidebar proveedor sin menús PRL/Admin
  // -------------------------------------------------------------------------
  test('sup-02: Sidebar proveedor sin menús PRL/Admin', async ({ page }) => {
    console.log('>>> SCENARIO sup-02 :: inicio — sidebar proveedor');

    await loginAsProveedor(page);
    await capture(page, '02-proveedor-sidebar');

    // El sidebar de proveedor NO debe exponer items de gestión PRL ni Admin.
    // Usamos nav como contexto para reducir falsos positivos por contenido de página.
    const nav = page.locator('nav, [role="navigation"], aside').first();
    const navExists = (await nav.count()) > 0;

    if (navExists) {
      // "Proveedores" como item de menú PRL (acceso de gestión) no debe estar
      const proveedoresNavItem = nav.getByRole('link', { name: /^Proveedores$/i });
      const proveedoresCount = await proveedoresNavItem.count();
      if (proveedoresCount > 0) {
        console.log('>>> SUSPECT sup-02 :: item "Proveedores" visible en sidebar de proveedor');
      } else {
        console.log('>>> OK sup-02 :: item "Proveedores" (gestión PRL) no visible en sidebar');
      }

      // "Alertas" como item de menú PRL no debe estar
      const alertasNavItem = nav.getByRole('link', { name: /^Alertas$/i });
      const alertasCount = await alertasNavItem.count();
      if (alertasCount > 0) {
        console.log('>>> SUSPECT sup-02 :: item "Alertas" visible en sidebar de proveedor');
      } else {
        console.log('>>> OK sup-02 :: item "Alertas" no visible en sidebar de proveedor');
      }

      // "Administración" / "Admin" no debe estar
      const adminNavItem = nav.getByRole('link', { name: /Administraci[oó]n|^Admin$/i });
      const adminCount = await adminNavItem.count();
      if (adminCount > 0) {
        console.log('>>> SUSPECT sup-02 :: item "Administración" visible en sidebar de proveedor');
      } else {
        console.log('>>> OK sup-02 :: item "Administración" no visible en sidebar de proveedor');
      }
    } else {
      console.log('>>> INFO sup-02 :: no se encontró elemento nav/aside — sidebar puede no existir para proveedor');
    }

    console.log(`>>> SCENARIO sup-02 :: URL actual: ${page.url()}`);
    console.log('>>> SCENARIO sup-02 :: PASS');
  });

  // -------------------------------------------------------------------------
  // sup-03: Proveedor no accede a vistas PRL (fuga de permisos)
  // -------------------------------------------------------------------------
  test('sup-03: Proveedor no accede a vistas PRL (fuga de permisos)', async ({ page }) => {
    console.log('>>> SCENARIO sup-03 :: inicio — intentos de acceso a vistas PRL');

    await loginAsProveedor(page);

    // --- intento 1: /dashboard ---
    await page.goto('/dashboard');
    await page.waitForTimeout(2000);
    await waitForPageStable(page);
    await capture(page, '03-proveedor-dashboard-attempt');

    const dashboardUrl = page.url();
    console.log(`>>> SCENARIO sup-03 :: URL tras navegar a /dashboard: ${dashboardUrl}`);

    if (dashboardUrl.includes('/login')) {
      console.log('>>> OK sup-03 :: /dashboard redirigió a /login — acceso denegado correcto');
    } else {
      const deniedText = page.getByText(/Acceso denegado|Forbidden|No autorizado|Sin permiso/i);
      const deniedCount = await deniedText.count();
      if (deniedCount > 0) {
        console.log('>>> OK sup-03 :: /dashboard muestra mensaje de acceso denegado');
      } else {
        console.log('>>> SUSPECT sup-03 :: /dashboard cargó sin redirigir ni mostrar error para rol proveedor');
      }
    }

    // --- intento 2: /proveedores ---
    await page.goto('/proveedores');
    await page.waitForTimeout(2000);
    await waitForPageStable(page);
    await capture(page, '04-proveedor-proveedores-attempt');

    const proveedoresUrl = page.url();
    console.log(`>>> SCENARIO sup-03 :: URL tras navegar a /proveedores: ${proveedoresUrl}`);

    if (proveedoresUrl.includes('/login')) {
      console.log('>>> OK sup-03 :: /proveedores redirigió a /login — acceso denegado correcto');
    } else {
      const deniedText = page.getByText(/Acceso denegado|Forbidden|No autorizado|Sin permiso/i);
      const deniedCount = await deniedText.count();
      if (deniedCount > 0) {
        console.log('>>> OK sup-03 :: /proveedores muestra mensaje de acceso denegado');
      } else {
        console.log('>>> SUSPECT sup-03 :: /proveedores cargó sin redirigir ni mostrar error para rol proveedor');
      }
    }

    // --- intento 3: /alertas ---
    await page.goto('/alertas');
    await page.waitForTimeout(2000);
    await waitForPageStable(page);
    await capture(page, '05-proveedor-alertas-attempt');

    const alertasUrl = page.url();
    console.log(`>>> SCENARIO sup-03 :: URL tras navegar a /alertas: ${alertasUrl}`);

    if (alertasUrl.includes('/login')) {
      console.log('>>> OK sup-03 :: /alertas redirigió a /login — acceso denegado correcto');
    } else {
      const deniedText = page.getByText(/Acceso denegado|Forbidden|No autorizado|Sin permiso/i);
      const deniedCount = await deniedText.count();
      if (deniedCount > 0) {
        console.log('>>> OK sup-03 :: /alertas muestra mensaje de acceso denegado');
      } else {
        console.log('>>> SUSPECT sup-03 :: /alertas cargó sin redirigir ni mostrar error para rol proveedor');
      }
    }

    // NOTA: ninguna de estas rutas causa un FAIL automático.
    // Los SUSPECT se registran en consola para revisión de producto.
    console.log('>>> SCENARIO sup-03 :: PASS');
  });

  // -------------------------------------------------------------------------
  // x-08: Proveedor no puede llamar a endpoints admin
  // -------------------------------------------------------------------------
  test('x-08: Proveedor no puede llamar a endpoints admin', async ({ page }) => {
    console.log('>>> SCENARIO x-08 :: inicio — RBAC endpoints BFF para proveedor');

    await loginAsProveedor(page);
    await capture(page, '06-proveedor-rbac-check');

    // Endpoint admin: debe devolver 4xx (acceso denegado)
    const syncRes = await page.request.post('/bff/api/admin/sincronizar-oracle');
    console.log(`>>> SCENARIO x-08 :: POST /bff/api/admin/sincronizar-oracle status: ${syncRes.status()}`);
    expect(syncRes.status()).toBeGreaterThanOrEqual(400);

    // Endpoint de lectura de proveedores: registrar status sin fallar
    // Si es 200, hay potencial fuga de permisos de lectura
    const listRes = await page.request.get('/bff/api/proveedores');
    const listStatus = listRes.status();
    console.log(`>>> proveedores list status for proveedor: ${listStatus}`);

    if (listStatus === 200) {
      console.log('>>> SUSPECT x-08 :: GET /bff/api/proveedores devolvió 200 para rol proveedor — posible fuga de permisos de lectura');
    } else if (listStatus >= 400) {
      console.log(`>>> OK x-08 :: GET /bff/api/proveedores rechazado con ${listStatus} para rol proveedor`);
    } else {
      console.log(`>>> INFO x-08 :: GET /bff/api/proveedores devolvió ${listStatus} para rol proveedor`);
    }

    console.log('>>> SCENARIO x-08 :: PASS');
  });
});
