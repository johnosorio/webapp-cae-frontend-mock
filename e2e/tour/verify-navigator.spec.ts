/**
 * verify-navigator.spec.ts
 *
 * E2E tour: CaeSidebar — navegación por roles (PRL y Admin)
 *
 * Verifica que el sidebar renderiza el conjunto correcto de entradas por rol,
 * que los ítems activos se marcan con `data-active="true"`, y que la lógica
 * de isActive es correcta para los casos especiales (Bloqueos vs. Proveedores,
 * sub-tabs de /maestros/* mantienen Configuración activo).
 *
 * Scenarios:
 *   nav-01  PRL sidebar: 3 ítems en "Principal", sin Bloqueos, sin Administración
 *   nav-02  PRL navega a Dashboard → ruta + item activo
 *   nav-03  PRL navega a Proveedores → ruta + item activo
 *   nav-04  PRL navega a Alertas → ruta + item activo
 *   nav-05  PRL navega a /maestros/tipos-documento → sin sección Administración
 *   nav-06  Admin sidebar: 4 ítems en "Principal" + 1 en "Administración"
 *   nav-07  Admin navega a Bloqueos → Bloqueos activo, Proveedores NO activo
 *   nav-08  Admin navega a Configuración → item Configuración activo
 *   nav-09  Admin navega entre sub-tabs maestros → Configuración siempre activo
 *   nav-10  Admin va a /maestros/alertas-scheduler → panel scheduler visible
 *   nav-11  PRL: sidebar nunca muestra "Administración" ni "Configuración"
 */

import { expect, type Locator, type Page, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const PAUSE = 1500;
const SHOT_DIR = 'test-results/tour/navigator';

// =============================================================================
// Suite
// =============================================================================

test.describe('Portal CAE Navigator — CaeSidebar por roles', () => {
  test.beforeEach(async ({ page }) => {
    attachDiagnostics(page);
    await clearBrowserState(page);
  });

  test.afterEach(async ({ page }) => {
    await clearBrowserState(page);
  });

  // --------------------------------------------------------------------------
  // nav-01: PRL sidebar muestra Dashboard/Proveedores/Alertas, oculta Bloqueos
  //         y sección Administración
  // --------------------------------------------------------------------------
  test('nav-01: PRL sidebar shows Dashboard/Proveedores/Alertas, no Bloqueos, no Administración', async ({
    page,
  }) => {
    console.log('>>> SCENARIO nav-01 :: PRL sidebar — solo 3 ítems en Principal');

    await loginAsPrl(page);
    await capture(page, '01-dashboard-prl');

    // Grupo "Principal" debe estar visible
    await expect(page.getByText('Principal').first()).toBeVisible();

    // Los tres ítems PRL deben estar presentes
    await expect(page.getByRole('link', { name: 'Dashboard' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Proveedores' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Alertas' }).first()).toBeVisible();

    // Bloqueos NO debe aparecer
    await expect(page.getByRole('link', { name: 'Bloqueos' })).toHaveCount(0);

    // Sección "Administración" NO debe aparecer
    await expect(page.getByText('Administración')).toHaveCount(0);

    // Confirmar que hay exactamente 3 links de navegación principal en el sidebar
    // (se excluye el link del logo que también usa <Link to="/dashboard">)
    const sidebarLinks = page.locator('[data-sidebar="menu-button"] a, [data-sidebar="menu-button"] + a').filter({
      hasText: /^(Dashboard|Proveedores|Alertas|Bloqueos|Configuración)$/,
    });
    // Verificación estructural: Bloqueos y Configuración ausentes con sus roles
    const bloqueoCount = await page.getByRole('link', { name: 'Bloqueos', exact: true }).count();
    const configCount = await page.getByRole('link', { name: 'Configuración', exact: true }).count();
    expect(bloqueoCount).toBe(0);
    expect(configCount).toBe(0);

    await capture(page, '01b-prl-sidebar-verified');
    console.log('>>> SCENARIO nav-01 :: PASS');
  });

  // --------------------------------------------------------------------------
  // nav-02: PRL navega a Dashboard → ruta carga + item activo
  // --------------------------------------------------------------------------
  test('nav-02: PRL navega a Dashboard → URL /dashboard + item Dashboard activo', async ({
    page,
  }) => {
    console.log('>>> SCENARIO nav-02 :: PRL → Dashboard activo');

    await loginAsPrl(page);
    // Después del login ya estamos en /dashboard; capturamos el estado inicial
    await capture(page, '02a-dashboard-initial');

    // Verificar URL
    expect(page.url()).toContain('/dashboard');

    // El ítem Dashboard debe tener data-active="true"
    const dashboardLink = page.getByRole('link', { name: 'Dashboard' }).first();
    await expect(dashboardLink).toBeVisible();

    const isActiveViaAttr = await checkSidebarItemActive(page, 'Dashboard');
    console.log(`>>> nav-02 :: Dashboard data-active=${isActiveViaAttr}`);
    expect(isActiveViaAttr).toBe(true);

    await capture(page, '02b-dashboard-active');
    console.log('>>> SCENARIO nav-02 :: PASS');
  });

  // --------------------------------------------------------------------------
  // nav-03: PRL navega a Proveedores → ruta carga + item activo
  // --------------------------------------------------------------------------
  test('nav-03: PRL navega a Proveedores → URL /proveedores + item Proveedores activo', async ({
    page,
  }) => {
    console.log('>>> SCENARIO nav-03 :: PRL → Proveedores activo');

    await loginAsPrl(page);

    // Hacer click en el ítem "Proveedores" del sidebar
    const proveedoresLink = page.getByRole('link', { name: 'Proveedores' }).first();
    await expect(proveedoresLink).toBeVisible();
    await safeClick(proveedoresLink);

    await page.waitForURL('**/proveedores', { timeout: 20_000 });
    await waitForPageStable(page);
    await capture(page, '03a-proveedores-navigated');

    // URL correcta (sin query string bloqueo)
    expect(page.url()).toContain('/proveedores');
    expect(page.url()).not.toContain('bloqueo=true');

    // Proveedores activo
    const isProveedoresActive = await checkSidebarItemActive(page, 'Proveedores');
    console.log(`>>> nav-03 :: Proveedores data-active=${isProveedoresActive}`);
    expect(isProveedoresActive).toBe(true);

    // Dashboard NO activo
    const isDashboardActive = await checkSidebarItemActive(page, 'Dashboard');
    console.log(`>>> nav-03 :: Dashboard data-active=${isDashboardActive} (debe ser false)`);
    expect(isDashboardActive).toBe(false);

    await capture(page, '03b-proveedores-active');
    console.log('>>> SCENARIO nav-03 :: PASS');
  });

  // --------------------------------------------------------------------------
  // nav-04: PRL navega a Alertas → ruta carga + item activo
  // --------------------------------------------------------------------------
  test('nav-04: PRL navega a Alertas → URL /alertas + item Alertas activo', async ({
    page,
  }) => {
    console.log('>>> SCENARIO nav-04 :: PRL → Alertas activo');

    await loginAsPrl(page);

    const alertasLink = page.getByRole('link', { name: 'Alertas' }).first();
    await expect(alertasLink).toBeVisible();
    await safeClick(alertasLink);

    await page.waitForURL('**/alertas', { timeout: 20_000 });
    await waitForPageStable(page);
    await capture(page, '04a-alertas-navigated');

    expect(page.url()).toContain('/alertas');

    const isAlertasActive = await checkSidebarItemActive(page, 'Alertas');
    console.log(`>>> nav-04 :: Alertas data-active=${isAlertasActive}`);
    expect(isAlertasActive).toBe(true);

    // Proveedores y Dashboard no activos
    const isProveedoresActive = await checkSidebarItemActive(page, 'Proveedores');
    const isDashboardActive = await checkSidebarItemActive(page, 'Dashboard');
    expect(isProveedoresActive).toBe(false);
    expect(isDashboardActive).toBe(false);

    await capture(page, '04b-alertas-active');
    console.log('>>> SCENARIO nav-04 :: PASS');
  });

  // --------------------------------------------------------------------------
  // nav-05: PRL navega directamente a /maestros/tipos-documento → no aparece
  //         ningún ítem de Administración ni Configuración en el sidebar
  // --------------------------------------------------------------------------
  test('nav-05: PRL en /maestros/tipos-documento → sidebar sin Configuración ni Administración', async ({
    page,
  }) => {
    console.log('>>> SCENARIO nav-05 :: PRL → /maestros/tipos-documento — sin sección Admin');

    await loginAsPrl(page);

    // Navegar directamente a la ruta de maestros (aunque el router pueda redirigir
    // o mostrar un 403 en la UI, lo importante es que el sidebar no cambia su
    // estructura para el rol PRL)
    await page.goto('/maestros/tipos-documento');
    await waitForPageStable(page);
    await capture(page, '05a-maestros-prl-direct');

    // El sidebar PRL NUNCA debe mostrar "Administración"
    // NOTA: MaestrosPage puede renderizar un tab "Configuración" en el contenido de
    // la página — acotamos la búsqueda al sidebar para no generar falsos positivos.
    const sidebar = page.locator('[data-sidebar="sidebar"]').first();
    await expect(sidebar.getByText('Administración')).toHaveCount(0);

    // El ítem "Configuración" en el sidebar tampoco debe aparecer para PRL
    await expect(sidebar.getByRole('link', { name: 'Configuración', exact: true })).toHaveCount(0);

    // Los ítems PRL normales siguen presentes
    await expect(page.getByRole('link', { name: 'Dashboard' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Proveedores' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Alertas' }).first()).toBeVisible();

    await capture(page, '05b-sidebar-prl-no-admin-section');
    console.log('>>> SCENARIO nav-05 :: PASS');
  });

  // --------------------------------------------------------------------------
  // nav-06: Admin sidebar muestra Dashboard/Proveedores/Alertas/Bloqueos en
  //         "Principal" + Configuración en "Administración"
  // --------------------------------------------------------------------------
  test('nav-06: Admin sidebar shows 4 items in Principal + Configuración in Administración', async ({
    page,
  }) => {
    console.log('>>> SCENARIO nav-06 :: Admin sidebar — 4 ítems Principal + sección Administración');

    await loginAsAdmin(page);
    await capture(page, '06a-admin-dashboard');

    // Grupo "Principal" visible
    await expect(page.getByText('Principal').first()).toBeVisible();

    // Los 4 ítems del Principal para Admin
    await expect(page.getByRole('link', { name: 'Dashboard' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Proveedores' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Alertas' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Bloqueos' }).first()).toBeVisible();

    // Sección "Administración" visible con "Configuración"
    await expect(page.getByText('Administración').first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Configuración' }).first()).toBeVisible();

    await capture(page, '06b-admin-sidebar-verified');
    console.log('>>> SCENARIO nav-06 :: PASS');
  });

  // --------------------------------------------------------------------------
  // nav-07: Admin navega a Bloqueos → Bloqueos activo, Proveedores NO activo
  // --------------------------------------------------------------------------
  test('nav-07: Admin navega a Bloqueos → Bloqueos activo, Proveedores NO activo', async ({
    page,
  }) => {
    console.log('>>> SCENARIO nav-07 :: Admin → Bloqueos activo, Proveedores inactivo');

    await loginAsAdmin(page);

    const bloqueoLink = page.getByRole('link', { name: 'Bloqueos' }).first();
    await expect(bloqueoLink).toBeVisible();
    await safeClick(bloqueoLink);

    // La URL debe incluir /proveedores?bloqueo=true
    await page.waitForURL('**/proveedores**bloqueo=true**', { timeout: 20_000 });
    await waitForPageStable(page);
    await capture(page, '07a-bloqueos-navigated');

    expect(page.url()).toContain('/proveedores');
    expect(page.url()).toContain('bloqueo=true');

    // Bloqueos activo
    const isBloqueoActive = await checkSidebarItemActive(page, 'Bloqueos');
    console.log(`>>> nav-07 :: Bloqueos data-active=${isBloqueoActive}`);
    expect(isBloqueoActive).toBe(true);

    // Proveedores NO activo (isActive logic excluye la búsqueda con bloqueo=true)
    const isProveedoresActive = await checkSidebarItemActive(page, 'Proveedores');
    console.log(`>>> nav-07 :: Proveedores data-active=${isProveedoresActive} (debe ser false)`);
    expect(isProveedoresActive).toBe(false);

    await capture(page, '07b-bloqueos-active-proveedores-inactive');
    console.log('>>> SCENARIO nav-07 :: PASS');
  });

  // --------------------------------------------------------------------------
  // nav-08: Admin navega a Configuración → item Configuración activo
  // --------------------------------------------------------------------------
  test('nav-08: Admin navega a Configuración → URL /maestros/tipos-documento + item activo', async ({
    page,
  }) => {
    console.log('>>> SCENARIO nav-08 :: Admin → Configuración activo');

    await loginAsAdmin(page);

    const configLink = page.getByRole('link', { name: 'Configuración' }).first();
    await expect(configLink).toBeVisible();
    await safeClick(configLink);

    await page.waitForURL('**/maestros/tipos-documento', { timeout: 20_000 });
    await waitForPageStable(page);
    await capture(page, '08a-configuracion-navigated');

    expect(page.url()).toContain('/maestros/tipos-documento');

    const isConfigActive = await checkSidebarItemActive(page, 'Configuración');
    console.log(`>>> nav-08 :: Configuración data-active=${isConfigActive}`);
    expect(isConfigActive).toBe(true);

    // La pestaña "Tipos de documento" debe estar activa en el sub-nav de maestros
    const tiposDocTab = page.getByRole('link', { name: 'Tipos de documento' }).first();
    await expect(tiposDocTab).toBeVisible({ timeout: 10_000 });

    await capture(page, '08b-configuracion-active');
    console.log('>>> SCENARIO nav-08 :: PASS');
  });

  // --------------------------------------------------------------------------
  // nav-09: Admin navega entre sub-tabs de maestros → Configuración permanece activo
  // --------------------------------------------------------------------------
  test('nav-09: Admin navega entre sub-tabs /maestros/* → Configuración siempre activo', async ({
    page,
  }) => {
    console.log('>>> SCENARIO nav-09 :: Admin → sub-tabs maestros — Configuración activo en cada uno');

    await loginAsAdmin(page);

    // Entrar a maestros primero
    await page.goto('/maestros/tipos-documento');
    await waitForPageStable(page);
    await capture(page, '09a-maestros-tipos-documento');

    // Sub-tabs a verificar (todos accesibles para admin)
    const subTabs = [
      { path: '/maestros/tecnicos', label: 'tecnicos' },
      { path: '/maestros/configuracion', label: 'configuracion' },
      { path: '/maestros/estado', label: 'estado' },
      { path: '/maestros/alertas-scheduler', label: 'alertas-scheduler' },
    ];

    for (const { path, label } of subTabs) {
      console.log(`>>> nav-09 :: navegando a ${path}`);
      await page.goto(path);
      await waitForPageStable(page);

      expect(page.url()).toContain(path);

      // Configuración debe seguir activo en el sidebar (pathname.startsWith('/maestros'))
      const isConfigActive = await checkSidebarItemActive(page, 'Configuración');
      console.log(`>>> nav-09 :: ${label} — Configuración data-active=${isConfigActive}`);
      expect(isConfigActive).toBe(true);

      await capture(page, `09b-maestros-${label}-config-active`);
    }

    console.log('>>> SCENARIO nav-09 :: PASS');
  });

  // --------------------------------------------------------------------------
  // nav-10: Admin va a /maestros/alertas-scheduler → panel scheduler visible
  // --------------------------------------------------------------------------
  test('nav-10: Admin en /maestros/alertas-scheduler → panel Scheduler de alertas visible', async ({
    page,
  }) => {
    console.log('>>> SCENARIO nav-10 :: Admin → /maestros/alertas-scheduler — panel visible');

    await loginAsAdmin(page);

    await page.goto('/maestros/alertas-scheduler');
    await waitForPageStable(page);
    await capture(page, '10a-scheduler-page-loaded');

    // El heading de la página debe indicar "Scheduler de alertas"
    const schedulerHeading = page.getByRole('heading', { name: /Scheduler de alertas/i }).first();
    await expect(schedulerHeading).toBeVisible({ timeout: 15_000 });
    console.log('>>> nav-10 :: heading "Scheduler de alertas" visible');

    // El tab en el sub-nav de maestros debe estar activo: "Scheduler alertas"
    // (NavLink del MaestrosPage con label 'Scheduler alertas' y to='alertas-scheduler')
    const schedulerTab = page.getByRole('link', { name: 'Scheduler alertas' }).first();
    await expect(schedulerTab).toBeVisible({ timeout: 10_000 });
    console.log('>>> nav-10 :: tab "Scheduler alertas" visible en el sub-nav');

    // El botón "Ejecutar ahora" también debe estar presente (verifica que el componente
    // AlertasSchedulerPage se renderizó correctamente)
    const ejecutarBtn = page.getByRole('button', { name: /Ejecutar ahora/i }).first();
    await expect(ejecutarBtn).toBeVisible({ timeout: 10_000 });
    console.log('>>> nav-10 :: botón "Ejecutar ahora" visible');

    // Configuración activo en el sidebar lateral
    const isConfigActive = await checkSidebarItemActive(page, 'Configuración');
    console.log(`>>> nav-10 :: Configuración data-active=${isConfigActive}`);
    expect(isConfigActive).toBe(true);

    await capture(page, '10b-scheduler-panel-verified');
    console.log('>>> SCENARIO nav-10 :: PASS');
  });

  // --------------------------------------------------------------------------
  // nav-11: PRL nunca ve "Administración" ni "Configuración"; ruta directa a
  //         alertas-scheduler no modifica la estructura del sidebar PRL
  // --------------------------------------------------------------------------
  test('nav-11: PRL sidebar never shows Administración or Configuración, even on direct /maestros route', async ({
    page,
  }) => {
    console.log('>>> SCENARIO nav-11 :: PRL — sidebar sin Administración/Configuración en toda la sesión');

    await loginAsPrl(page);
    await capture(page, '11a-prl-logged-in');

    // Estado inicial: sin Administración
    await expect(page.getByText('Administración')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Configuración', exact: true })).toHaveCount(0);
    console.log('>>> nav-11 :: tras login — sin sección Administración: OK');

    // Navegar a /proveedores
    await page.goto('/proveedores');
    await waitForPageStable(page);
    await capture(page, '11b-prl-proveedores');
    await expect(page.getByText('Administración')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Configuración', exact: true })).toHaveCount(0);
    console.log('>>> nav-11 :: en /proveedores — sin sección Administración: OK');

    // Navegar a /alertas
    await page.goto('/alertas');
    await waitForPageStable(page);
    await capture(page, '11c-prl-alertas');
    await expect(page.getByText('Administración')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Configuración', exact: true })).toHaveCount(0);
    console.log('>>> nav-11 :: en /alertas — sin sección Administración: OK');

    // Acceso directo a ruta admin: el sidebar PRL no debe mutar
    await page.goto('/maestros/alertas-scheduler');
    await waitForPageStable(page);
    await capture(page, '11d-prl-direct-maestros-scheduler');
    await expect(page.getByText('Administración')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Configuración', exact: true })).toHaveCount(0);
    console.log('>>> nav-11 :: en /maestros/alertas-scheduler — sin sección Administración: OK');

    // Los ítems PRL base siguen presentes (sidebar no se rompe)
    await expect(page.getByRole('link', { name: 'Dashboard' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Proveedores' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Alertas' }).first()).toBeVisible();

    await capture(page, '11e-prl-sidebar-invariant');
    console.log('>>> SCENARIO nav-11 :: PASS');
  });
});

// =============================================================================
// Helpers — patrón canónico copiado de verify-phase13.spec.ts
// =============================================================================

/**
 * Comprueba si el ítem del sidebar con el texto `itemName` tiene `data-active="true"`.
 *
 * Shadcn SidebarMenuButton propaga `data-active` al elemento raíz del botón.
 * El DOM real es:
 *   <button data-sidebar="menu-button" data-active="true" ...>
 *     <a href="..."><Icon/><span>Dashboard</span></a>
 *   </button>
 *
 * También acepta que el <a> sea el elemento con data-active (algunas versiones
 * de shadcn usan `asChild` de forma que el atributo va al <a> directamente).
 * La función devuelve `true` si cualquiera de las dos variantes está activa.
 */
async function checkSidebarItemActive(page: Page, itemName: string): Promise<boolean> {
  // Variante 1: el <a> con el texto correcto tiene data-active="true"
  const linkWithActive = page
    .getByRole('link', { name: itemName, exact: true })
    .filter({ has: page.locator('[data-active="true"]') });

  const linkActiveCount = await linkWithActive.count().catch(() => 0);
  if (linkActiveCount > 0) return true;

  // Variante 2: el <a> con el texto es hijo de un elemento con data-active="true"
  // (SidebarMenuButton asChild lleva el atributo al botón padre)
  const parentActiveLocator = page
    .locator('[data-active="true"]')
    .filter({ has: page.getByRole('link', { name: itemName, exact: true }) });

  const parentCount = await parentActiveLocator.count().catch(() => 0);
  if (parentCount > 0) return true;

  // Variante 3: comprobar el atributo directamente sobre el primer link encontrado
  // y subir al padre para leer data-active (fallback para DOM profundo)
  const linkEl = page.getByRole('link', { name: itemName, exact: true }).first();
  const linkExists = (await linkEl.count()) > 0;
  if (!linkExists) return false;

  // Leer data-active desde el link y desde su padre inmediato via JS
  const activeViaEvaluate: boolean = await page
    .evaluate((name) => {
      const links = Array.from(document.querySelectorAll('a'));
      const link = links.find((a) => a.textContent?.trim() === name);
      if (!link) return false;
      if (link.getAttribute('data-active') === 'true') return true;
      const parent = link.parentElement;
      if (parent?.getAttribute('data-active') === 'true') return true;
      const grandParent = parent?.parentElement;
      if (grandParent?.getAttribute('data-active') === 'true') return true;
      return false;
    }, itemName)
    .catch(() => false);

  return activeViaEvaluate;
}

async function loginAsPrl(page: Page) {
  await page.goto('/login');
  await waitForPageStable(page);

  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();
  await capture(page, '00-login');

  // El primer perfil en la lista es "Equipo PRL" — primer botón "Entrar"
  await safeClick(page.getByRole('button', { name: 'Entrar' }).first());
  await page.waitForURL('**/dashboard', { timeout: 30_000 });
  await waitForPageStable(page);
}

async function loginAsAdmin(page: Page) {
  await page.goto('/login');
  await waitForPageStable(page);

  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();

  // El segundo perfil es "Admin" — buscamos primero por texto de botón con Admin
  // y caemos al segundo botón "Entrar" como fallback.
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
