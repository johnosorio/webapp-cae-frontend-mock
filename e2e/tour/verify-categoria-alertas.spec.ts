import { test, expect } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const SHOT_DIR = 'test-results/tour/categoria-alertas';
const PAUSE = 800;

test('filtro Categoría en página de Alertas', async ({ page }) => {
  // 1. Login simulado
  await page.goto('/login');
  await page.waitForLoadState('load');
  await page.waitForTimeout(PAUSE);
  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();
  await page.screenshot({ path: `${SHOT_DIR}/01-login.png`, fullPage: true });

  await page.getByRole('button', { name: 'Entrar' }).first().click();
  await page.waitForURL('**/dashboard', { timeout: 30_000 });
  await page.waitForTimeout(PAUSE);
  await page.screenshot({ path: `${SHOT_DIR}/02-dashboard.png`, fullPage: true });

  // 2. Navegar a Alertas
  await page.goto('/alertas');
  await page.waitForLoadState('load');
  await page.waitForTimeout(PAUSE * 2);
  await page.screenshot({ path: `${SHOT_DIR}/03-alertas-inicial.png`, fullPage: true });

  // 3. Verificar que el label Categoría existe
  await expect(page.getByText(/categoría/i).first()).toBeVisible();

  // 4. Detectar si el filtro está deshabilitado (backend sin categoriaDoc)
  const triggerCategoria = page.locator('[id="filtro-categoria"]');
  await expect(triggerCategoria).toBeVisible();

  const deshabilitado = await triggerCategoria.isDisabled();
  console.log(`\n🔎 Filtro Categoría deshabilitado: ${deshabilitado}`);

  if (deshabilitado) {
    console.log('⚠️  Backend aún no devuelve categoriaDoc — filtro en estado "pendiente de sincronización"');
    await expect(page.getByText(/pendiente de sincronización/i)).toBeVisible();
    await page.screenshot({ path: `${SHOT_DIR}/04-filtro-deshabilitado.png`, fullPage: true });

    // Intentar sincronizar desde Maestros > Configuración
    console.log('📡 Navegando a Maestros > Configuración para sincronizar Oracle...');
    await page.goto('/maestros/configuracion');
    await page.waitForLoadState('load');
    await page.waitForTimeout(PAUSE);
    await page.screenshot({ path: `${SHOT_DIR}/05-maestros-config.png`, fullPage: true });

    const btnSync = page.getByRole('button', { name: /sincronizar ahora/i });
    await expect(btnSync).toBeVisible();
    await btnSync.click();
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${SHOT_DIR}/06-post-sync.png`, fullPage: true });

    // Volver a Alertas y verificar si el filtro se habilitó
    await page.goto('/alertas');
    await page.waitForLoadState('load');
    await page.waitForTimeout(PAUSE * 2);
    await page.screenshot({ path: `${SHOT_DIR}/07-alertas-post-sync.png`, fullPage: true });

    const deshabilitadoPostSync = await triggerCategoria.isDisabled();
    console.log(`🔎 Filtro Categoría después de sync — deshabilitado: ${deshabilitadoPostSync}`);

    if (deshabilitadoPostSync) {
      console.log('ℹ️  El filtro sigue deshabilitado: /alertas usa Oracle directo — los servicios backend deben recompilarse con el nuevo campo');
      return;
    }
  }

  // 5. Filtro habilitado — probar cada categoría
  console.log('✅ Filtro Categoría habilitado — probando opciones...');

  const filasBefore = await page.getByRole('row').count();
  console.log(`   Filas iniciales: ${filasBefore}`);

  // Diagnosticar el elemento con id="filtro-categoria"
  const tagName = await triggerCategoria.evaluate((el) => el.tagName);
  const role = await triggerCategoria.evaluate((el) => el.getAttribute('role'));
  const ariaExpanded = await triggerCategoria.evaluate((el) => el.getAttribute('aria-expanded'));
  console.log(`   trigger: tag=${tagName} role=${role} aria-expanded=${ariaExpanded}`);

  // Radix SelectTrigger renderiza como <button role="combobox"> — usar ese locator
  const comboboxes = page.getByRole('combobox');
  const count = await comboboxes.count();
  console.log(`   comboboxes encontrados: ${count}`);
  for (let i = 0; i < count; i++) {
    const text = await comboboxes.nth(i).innerText();
    const id = await comboboxes.nth(i).getAttribute('id');
    console.log(`     [${i}] id=${id} text="${text}"`);
  }

  // helper: seleccionar opción usando getByRole('combobox') indexado
  const categoriaCombobox = page.locator('[id="filtro-categoria"]');

  const selectOption = async (pattern: RegExp): Promise<boolean> => {
    await page.locator('[role="listbox"]').waitFor({ state: 'visible', timeout: 8000 }).catch(() => null);
    const opts = await page.locator('[role="option"]').allInnerTexts();
    console.log(`   opts: ${JSON.stringify(opts)}`);
    const target = page.locator('[role="option"]').filter({ hasText: pattern });
    if ((await target.count()) === 0) {
      console.log(`   Opción ${pattern} no disponible — cerrando dropdown`);
      await page.keyboard.press('Escape');
      return false;
    }
    await target.first().click();
    return true;
  };

  // Certificado
  await categoriaCombobox.first().click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${SHOT_DIR}/08-dropdown-abierto.png`, fullPage: true });
  const selCert = await selectOption(/certificado/i);
  if (selCert) {
    await page.waitForTimeout(PAUSE);
    await page.screenshot({ path: `${SHOT_DIR}/09-filtro-certificado.png`, fullPage: true });
    console.log(`   Filas Certificado: ${await page.getByRole('row').count()}`);
  }

  // Trabajador
  await categoriaCombobox.first().click();
  await page.waitForTimeout(400);
  const selTrab = await selectOption(/trabajador/i);
  if (selTrab) {
    await page.waitForTimeout(PAUSE);
    await page.screenshot({ path: `${SHOT_DIR}/10-filtro-trabajador.png`, fullPage: true });
    console.log(`   Filas Trabajador: ${await page.getByRole('row').count()}`);
  }

  // Vehículo
  await categoriaCombobox.first().click();
  await page.waitForTimeout(400);
  const selVeh = await selectOption(/veh[ií]culo/i);
  if (selVeh) {
    await page.waitForTimeout(PAUSE);
    await page.screenshot({ path: `${SHOT_DIR}/11-filtro-vehiculo.png`, fullPage: true });
    console.log(`   Filas Vehículo: ${await page.getByRole('row').count()}`);
  }

  // Combinar con Severidad
  await categoriaCombobox.first().click();
  await page.waitForTimeout(400);
  const selCert2 = await selectOption(/certificado/i);
  if (selCert2) {
    const triggerSeveridad = page.locator('[id="filtro-severidad"]');
    await triggerSeveridad.click();
    await page.waitForTimeout(400);
    const opcionesSev = page.locator('[role="option"]');
    if (await opcionesSev.count() > 1) {
      await opcionesSev.nth(1).click();
      await page.waitForTimeout(PAUSE);
      await page.screenshot({ path: `${SHOT_DIR}/12-combinado-categoria-severidad.png`, fullPage: true });
      console.log(`   Filas Certificado + Severidad: ${await page.getByRole('row').count()}`);
    }
  }

  // Restablecer a "Todas"
  await categoriaCombobox.first().click();
  await page.waitForTimeout(400);
  await selectOption(/todas/i);
  await page.waitForTimeout(PAUSE);
  await page.screenshot({ path: `${SHOT_DIR}/13-todas-final.png`, fullPage: true });
  console.log(`   Filas con "Todas": ${await page.getByRole('row').count()}`);
  console.log('\n✅ Test completado');
});
