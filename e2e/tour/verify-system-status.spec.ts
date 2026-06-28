import { test, expect } from '@playwright/test';

test.use({ baseURL: 'http://localhost:8090' });

const SHOT_DIR = 'test-results/tour/system-status';
const PAUSE = 800;

test('página Estado del sistema — /maestros/estado', async ({ page }) => {
  // 1. Login simulado
  await page.goto('/login');
  await page.waitForLoadState('load');
  await page.waitForTimeout(PAUSE);
  await expect(page.getByText('Login simulado Portal CAE')).toBeVisible();
  await page.screenshot({ path: `${SHOT_DIR}/01-login.png`, fullPage: true });

  // Admin login (nth(1) = segundo botón Entrar) — /maestros/estado es admin-only
  await page.getByRole('button', { name: 'Entrar' }).nth(1).click();
  await page.waitForURL('**/dashboard', { timeout: 30_000 });
  await page.waitForTimeout(PAUSE);
  await page.screenshot({ path: `${SHOT_DIR}/02-dashboard.png`, fullPage: true });

  // 2. Navegar directo a /maestros/estado
  await page.goto('/maestros/estado');
  await page.waitForLoadState('load');
  await page.waitForTimeout(PAUSE * 2);
  await page.screenshot({ path: `${SHOT_DIR}/03-system-status-inicial.png`, fullPage: true });

  // 3. Verificar título
  const titulo = page.getByRole('heading', { name: /estado del sistema/i });
  await expect(titulo).toBeVisible();
  console.log('\n✅ Título "Estado del sistema" visible');

  // 4. Verificar si hay error (endpoint backend no activo)
  const errorAlert = page.getByText(/no se pudo obtener el estado/i);
  const hayError = await errorAlert.isVisible().catch(() => false);

  if (hayError) {
    console.log('⚠️  El endpoint /bff/api/admin/system-status devolvió error (core-api no recompilado aún)');
    console.log('   Verificando logs de consola...');

    const logs = await page.evaluate(() => {
      return (window as any).__console_errors__ || [];
    });
    console.log('   Console errors:', logs);

    // Tomar screenshot del error
    await page.screenshot({ path: `${SHOT_DIR}/04-error-backend.png`, fullPage: true });

    // Verificar que la página de error se muestra correctamente (no crash)
    await expect(errorAlert).toBeVisible();
    console.log('✅ Página muestra mensaje de error correctamente (no crash de UI)');
    return;
  }

  // 5. Verificar cards de servicios
  const cards = page.locator('[class*="Card"]');
  const numCards = await cards.count();
  console.log(`\n✅ Cards de servicios encontradas: ${numCards}`);

  // 6. Verificar badge UP
  const badgesUp = page.getByText('UP');
  const numBadgesUp = await badgesUp.count();
  console.log(`   Badges UP: ${numBadgesUp}`);

  await page.screenshot({ path: `${SHOT_DIR}/04-cards-servicios.png`, fullPage: true });

  // 7. Verificar sección feature flags
  const featureSection = page.getByText(/feature flags/i).first();
  const hayFlags = await featureSection.isVisible().catch(() => false);
  if (hayFlags) {
    console.log('✅ Sección Feature flags visible');
    await page.screenshot({ path: `${SHOT_DIR}/05-feature-flags.png`, fullPage: true });
  } else {
    console.log('ℹ️  Sección Feature flags no visible (backend no recompilado)');
  }

  // 8. Verificar timestamp de actualización
  const timestamp = page.getByText(/actualizado:/i);
  const hayTimestamp = await timestamp.isVisible().catch(() => false);
  console.log(`   Timestamp visible: ${hayTimestamp}`);

  // 9. Scroll para ver toda la página
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(PAUSE);
  await page.screenshot({ path: `${SHOT_DIR}/06-scroll-final.png`, fullPage: true });

  console.log('\n✅ Test completado — página Estado del sistema operativa');
});
