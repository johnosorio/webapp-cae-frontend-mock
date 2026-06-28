# webapp-cae-frontend

Frontend SPA del Portal CAE — consume solo `/bff/*` (Backend For Frontend). No contiene lógica de autenticación directa contra Entra ID; todo el flujo de auth pasa por el BFF.

## Stack

| Tecnología | Versión |
|---|---|
| React | 18.3.1 |
| Vite | 7.1.2 |
| TypeScript | 5.8.3 |
| react-router-dom | 7.8.0 |
| axios | 1.11.0 |
| @tanstack/react-query | 5.59.0 |
| @mui/material | 7.3.4 |
| i18next + react-i18next | 25.6.0 + 16.1.3 |

## Instalación y arranque

```bash
# Instalar dependencias
npm install

# Arrancar en modo desarrollo (puerto 8080, proxy /bff → localhost:8090)
npm run dev

# Build de producción
npm run build

# Vista previa del build
npm run preview

# Tests
npm test

# Linting
npm run lint
```

## Variables de entorno

Las variables se inyectan en build time con prefijo `VITE_`. Existen tres archivos de entorno en el repositorio:

| Variable | Descripción | `.env.development` | `.env.test` | `.env.production` |
|---|---|---|---|---|
| `VITE_BFF_BASE_URL` | URL base del BFF | `http://localhost:8090` | `https://cae-bff-test.aks.ontime.es` | `https://cae-bff.aks.ontime.es` |
| `VITE_APP_ENV` | Ambiente activo | `dev` | `test` | `prod` |
| `VITE_MAX_UPLOAD_SIZE_MB` | Tamaño máximo de upload | `10` | `10` | `10` |

Para valores locales no versionados, usar `.env.local` (ignorado por git).

**IMPORTANTE:** No existen ni deben existir variables frontend para configurar Entra ID en este proyecto.

## Auth

El frontend NO gestiona tokens. El flujo de autenticación completo es:

1. Al montar, `AuthProvider` llama a `GET /bff/auth/user-info`.
2. Si responde 200 → usuario autenticado, se almacena en React Context.
3. Si responde 401 → `PrivateRoutes` redirige a `/bff/auth/login` (BFF inicia el flujo OIDC con Entra ID).
4. El BFF gestiona cookies HttpOnly de sesión. El frontend nunca ve ni almacena tokens.

En desarrollo local, el BFF puede configurarse con `AUTH_MODE=simulated` para devolver un usuario simulado sin Entra ID real.

## Estructura

```
src/
  app/
    App.tsx                    # Composición de providers
    layout/MainLayout.tsx      # Layout principal con Outlet
    pages/NotFound.tsx         # Página 404
    providers/
      AuthProvider/            # Gestión de sesión vía /bff/auth/user-info
      I18nProvider/            # Bootstrap i18next
    routes/
      index.tsx                # createBrowserRouter
      PrivateRoutes.tsx        # Guard de autenticación
      paths.ts                 # Constantes de rutas
  modules/
    auth/pages/LoginRedirect.tsx
    dashboard/pages/DashboardPage.tsx
  shared/
    i18n/index.ts
    services/
      auth.ts                  # Llamadas al BFF /bff/auth/*
      http.ts                  # Cliente axios (VITE_BFF_BASE_URL + cookies)
    types/UserInfo.ts
  main.tsx
```

## Nota sobre @ontime/ui-lib

**NO instalar `@ontime/ui-lib`** hasta confirmar acceso al Nexus privado (Q-DEVOPS-02).
El registro npm de Ontime requiere credenciales de `http://devservices.ontime.es:8081`.
Contactar con DevOps Ontime para obtener acceso antes de añadir esta dependencia.

## CI/CD

El pipeline de Jenkins delega todo el build/push/deploy al job central `arq-aks` con arquetipo `arq-node`.
Ver `Jenkinsfile` para la configuración. GRUPO=CAE, PROYECTO=webapp-cae-frontend.
