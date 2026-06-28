/**
 * Configuración de i18next para el Portal CAE.
 * Locale base: es (castellano).
 * Se inicializa de forma síncrona — sin llamadas de red (recursos embebidos).
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

i18n.use(initReactI18next).init({
  lng: 'es',
  fallbackLng: 'es',
  defaultNS: 'common',
  ns: ['common'],
  resources: {
    es: {
      common: {
        'app.title': 'Portal CAE',
        'app.loading': 'Cargando...',
        'app.not_found': 'Página no encontrada',
        'auth.login': 'Iniciar sesión',
        'auth.logout': 'Cerrar sesión',
        'auth.error': 'Error al verificar la sesión',
        'dashboard.title': 'Dashboard',
        'dashboard.welcome': 'Bienvenido',
      },
    },
  },
  interpolation: {
    escapeValue: false, // React ya escapa los valores
  },
});

export default i18n;
