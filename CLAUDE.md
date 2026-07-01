# webapp-cae-frontend-mock — Instrucciones locales

Estas instrucciones son específicas de este repositorio y complementan el `CLAUDE.md` raíz del monorepo.

---

## Qué es este repo

`webapp-cae-frontend-mock` es un **mock de solo frontend**, sin conexión a ningún backend.
Su propósito es construir la UI del Portal CAE vista a vista, con datos hardcodeados en stories
de Storybook, para validar componentes y flujos antes de conectar el BFF real.

**No hay servidor. No hay base de datos. No hay red.** Solo React + Vite + Storybook.

---

## Modo de trabajo

- Responder en español por defecto.
- Antes de implementar cualquier componente, leer los archivos del módulo correspondiente.
- No instalar dependencias sin confirmar con el usuario.
- No hacer commits salvo petición explícita.

---

## Stack local

- React 18 + Vite + TypeScript
- Tailwind v4 (`@theme inline` en `index.css` — los tokens CSS van ahí)
- shadcn/ui como librería de primitivos
- Storybook 9 con Vitest para tests de componentes
- MSW para mocking de API en Storybook

---

## Convenciones de código

### Stories

- Sin `title` en el objeto `meta` — Storybook lo infiere del path
- Satisfacer `Meta<typeof Componente>` y `StoryObj<typeof Componente>`
- Args inline en cada story, no en `meta.args`
- Callbacks: `fn()` importado de `'storybook/test'` (NO `'@storybook/test'`)
- Mock data: constante a nivel de módulo anotada con `// TODO: reemplazar con useQuery`

### Filtros server-side

Los componentes con paginación server-side usan **patrón batch**: los filtros se confirman
todos juntos al pulsar "Buscar" o Enter — no se relanza la consulta al cambiar cada selector.
El callback `onBuscar` recibe todos los filtros como objeto `{ campo1, campo2, ... }`.

### Tokens CSS / Tailwind

Los tokens de color van en `src/index.css` dentro de `:root` **y** en `@theme inline`.
Sin el mapeo en `@theme inline`, Tailwind v4 no genera las clases utilitarias.
Token `--warning` y `--warning-foreground` ya están añadidos (añadidos 2026-06-29).

### Importaciones

- Alias `@/` → `src/`
- Primitivos UI: `@/components/ui/*`
- No importar desde `@storybook/test`; usar `storybook/test`

---

## Fuentes canónicas de API (specs del arquitecto)

Toda decisión sobre qué endpoints necesita el frontend se contrasta **únicamente** contra
los specs OpenAPI del arquitecto. Están en:

```
paquete/assets/api-pablo/api-spec/
  openapi-documents-api.yaml      ← spec de documents-api
  openapi-suppliers-api.yaml      ← spec de suppliers-api
  dashboard-api-requirements.md   ← gaps del dashboard analizados
  centro-documentacion-api-requirements.md  ← gaps del Centro de Documentación
```

El BFF futuro (`ws-cae-bff`) es la única frontera que importa desde el frontend.

---

## Regla de perspectiva para análisis de API

> **El frontend mock no conoce tablas, DDL, esquemas Oracle ni implementación de backend.**

Cuando se analiza qué endpoints necesita una vista, la única pregunta válida es:

1. ¿Qué datos necesita renderizar el componente? (inferir de props, tipos, mock data)
2. ¿El spec OpenAPI del arquitecto expone ya ese dato? (buscar en los YAMLs)
3. Si no existe: documentar el gap como **endpoint requerido al BFF** con su contrato (path, method, query params, response schema)

**Nunca** razonar desde tablas de BD, columnas Oracle, DDL o implementación interna del backend.
La evidencia de que un endpoint no existe es "no aparece en el spec" — no "la tabla no tiene esa columna".

---

## MDs de requisitos de API — formato y estilo

Los documentos de gaps siguen el estilo de `dashboard-api-requirements.md`:

- Cabecera: fecha, origen, APIs afectadas
- Tabla de componentes de la vista con su naturaleza (estático / dinámico)
- Mapeo de dominios frontend ↔ API cuando aplique
- Por cada endpoint nuevo: bloque YAML con `operationId`, `method`, `path`, `query params`, `response 200`
- Puente temporal cuando exista alternativa degradada; "sin puente viable" cuando no
- Tabla de gaps — resumen ejecutivo
- Tabla de prioridad con 🔴 Bloqueante / 🟡 Alta / 🟢 Media

---

## Módulos implementados (estado 2026-06-29)

| Módulo | Path | Estado |
|---|---|---|
| `dashboard` | `/` | Componentes KPI + AlertasDashboardTable con filtros batch server-side |
| `documentacion` | `/documentacion` | Centro de Documentación — hero, cards, activity feed (datos hardcodeados) |
| `alertas` | `/alertas` | Stub limpio |
| `cumplimiento` | `/cumplimiento` | Stub limpio |
| `documentos` | `/documentos` | CargarDocumentoPage, RevisarDocumentoPage, HistorialVersionesPage (stubs) |
| `maestros` | `/maestros` | Stubs limpios |
| `proveedores` | `/proveedores` | DocumentosTab, DocumentacionCaeTab |
| `auth` | — | MockAuthProvider con role switcher (VITE_MOCK_MODE) |

---

## Gaps de API documentados

### Dashboard (`dashboard-api-requirements.md`)

| # | Componente | Endpoint | Prioridad |
|---|---|---|---|
| E1 | ProveedoresActivosKpiCard | `GET /suppliers/summary` | 🟢 Media |
| E2 | ComplianceKpiCard | `GET /documents/compliance/summary` | 🔴 Bloqueante |
| E3 | AlertasKpiCard | `GET /documents/issues/summary` | 🟡 Alta |
| E4 | RevisionesPendientesKpiCard | `GET /documents/summary` | 🟢 Media |
| E5 | AlertasDashboardTable | `GET /documents/issues/grouped` | 🔴 Bloqueante |
| C1 | Combo Dominio | `GET /resource-types` (ya existe; BFF debe exponerlo) | 🟡 Alta |
| C2 | Combo Nivel de Riesgo | `GET /risk-levels` (ya existe) | 🟢 Media |

**Nota E5:** el param `supplierName` (búsqueda parcial por nombre de proveedor, filtro `filtroProveedor`
del componente) fue añadido al spec propuesto el 2026-06-29. Es distinto de `supplierId` (ID exacto
para contexto de navegación).

### Centro de Documentación (`centro-documentacion-api-requirements.md`)

| # | Componente | Endpoint | Prioridad |
|---|---|---|---|
| D1 | DocCenterActivityFeed | `GET /documents/activity` | 🔴 Bloqueante |
| D2 | DocCenterModuleCard "Cola de Revisión" | `GET /documents/review-queue/summary` | 🟡 Alta |
| D3 | "Ver Todo" | Reutiliza D1 + definir ruta frontend | 🟡 Alta |
| D4 | "Exportar Auditoría" | `GET /documents/activity/export` | ELIMINADA (2026-07-01) — botón removido del Centro de Documentación, no hace falta ahora |

**Nota D1/D3:** comparten el modelo `ActivityEvent` — deben diseñarse juntos.
El criterio de "urgente" para D2 requiere decisión de producto antes de implementar.
