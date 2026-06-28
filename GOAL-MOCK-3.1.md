# GOAL: Maqueta visual CAE v3.1 con datos simulados JSON

> **Alcance**: demo visual para explorar la interfaz. No es un prototipo conectado al BFF.
> Los datos son JSON estáticos. El criterio de done es que la UI sea navegable, no que
> las rutas de API coincidan con el BFF real.

## Contexto del proyecto

Estás trabajando en `repos/webapp-cae-frontend-mock` — una SPA React+Vite+TypeScript
que ya tiene:
- Stack: React 18, Vite, TypeScript, TailwindCSS, shadcn/ui (Radix), React Query,
  Axios (en shared/services/http.ts), React Router v6, i18next, Lucide icons
- Estructura: src/modules/{alertas,auth,dashboard,maestros,proveedores}/,
  src/shared/services/, src/components/ui/, src/app/{layout,routes,providers}/
- Layout completo: CaeLayout, CaeSidebar, CaeTopbar, CaeNotificacionesBell
- **AuthProvider existente llama a `/bff/auth/user-info` — en mock mode sin BFF esto
  falla y bloquea la app. Ver sección "Auth en mock mode" más abajo.**
- UI components ya existentes: Button, Badge, Card, Dialog, Table, Input, Select,
  Drawer, Sheet, etc.

Las especificaciones de vistas están en `paquete/assets/views/` — 76 archivos
`V-{NODO-ID}-{FLUJO}.md`. Cada uno define:
- Qué muestra (campos, estados, mensajes literales)
- Acciones disponibles (CTAs con destino)
- Reglas de comportamiento (condicionales, validaciones, errores exactos)
- Navegación (mapa entry→exit)

Los 14 procesos están en `paquete/assets/processes/P-NN-*.md`.

## Objetivo

Implementar la maqueta visual completa de los flujos principales del portal CAE,
con datos simulados en JSON estáticos, manteniendo la misma interfaz de servicios
para conectar al BFF real cuando esté disponible.

---

## Arquitectura de datos simulados

### Patrón obligatorio: Mock Service Layer

**NO modificar** `shared/services/http.ts`. Crear en su lugar:

```
src/shared/services/mock/
  db.json              ← base de datos simulada completa
  mockClient.ts        ← cliente mock con misma interfaz que http.ts
  index.ts             ← re-exporta mockClient como http cuando VITE_MOCK_MODE=true
```

### Puerto del servidor de desarrollo

`vite.config.ts` **ya tiene un bloque `server`** con `port: 8090` y un proxy
`/bff → localhost:8080`. Editar ese bloque existente — no añadir uno nuevo —
cambiando solo el puerto a 9090:

```ts
// vite.config.ts — editar el bloque server EXISTENTE
server: {
  port: 9090,
  strictPort: true,
  host: true,
  // mantener el proxy existente tal como está
  proxy: { ... }
}
```

```bash
# .env.local (para modo mock)
VITE_MOCK_MODE=true
VITE_BFF_BASE_URL=http://localhost:8080   # ignorado en mock mode
```

En mock mode el BFF no necesita estar levantado. El mock corre en
http://localhost:9090 completamente independiente.

### Import pattern en módulos de servicio

```ts
// shared/services/proveedores.ts
import { http } from '../mock';  // o '../http' — mismo contrato
```

### Auth en mock mode (bloqueante — implementar primero)

El `AuthProvider` existente llama a `GET /bff/auth/user-info` en mount. Sin BFF
activo esto falla y la app redirige al login, impidiendo explorar cualquier vista.

Solución mínima: cuando `VITE_MOCK_MODE=true`, el `AuthProvider` (o un
`MockAuthProvider` que lo reemplace) devuelve directamente un usuario hardcodeado
sin hacer ninguna llamada de red:

```ts
// src/app/providers/MockAuthProvider.tsx
const MOCK_USER = {
  id: 'u1',
  nombre: 'María López',
  roles: ['cae-equipo-prl'],   // ← roles es ARRAY, no campo singular
};

// Opcionalmente: botón en la UI para cambiar entre 'cae-equipo-prl' y 'cae-admin'
// (permite probar las diferencias de permisos sin recargar)
```

Para lógica de permisos en componentes, usar `user.roles.includes('cae-admin')`,
**no** `user.rol === 'cae-admin'` (el campo es array).

### mockClient.ts

Intercepta **todas** las llamadas de la capa de servicios — GET, POST, PATCH y
subidas de archivo — y resuelve desde db.json. Para la demo, la subida de archivo
simplemente devuelve el documento simulado sin procesar el binario real.

Simula latencia (150–300 ms). Los errores se devuelven con estructura ProblemDetail:

```ts
{ type: "https://cae.ontime.es/errors/{code}", title: "...", status: 4xx, detail: "..." }
```

El mockClient devuelve `Promise<AxiosResponse<T>>` con la misma forma que Axios.

**db.json debe estar en camelCase** — `http.ts` tiene un interceptor `humps.camelizeKeys`
que transforma snake_case→camelCase en las respuestas reales; el mockClient debe
entregar datos ya en camelCase para que los componentes los reciban en el mismo formato.

### Estructura de db.json

```json
{
  "proveedores": [],           // 5 proveedores con nivelRiesgo A/B/C/D
  "contratos": [],             // 8 contratos distribuidos entre proveedores
  "trabajadores": [],          // 12 trabajadores asignados a contratos
  "trabajadoresAutonomos": [], // 3 autónomos (sujeto nuevo v3.1)
  "vehiculos": [],             // 4 vehículos
  "centrosTrabajo": [],        // 2 centros (sujeto nuevo v3.1)
  "eventosCoordinacion": [],   // 2 eventos (sujeto nuevo v3.1)
  "documentos": [],            // 25 documentos en estados mixtos
  "tiposDocumento": [],        // 12 tipos del catálogo CAT-D01/D02
  "alertas": [],               // 10 alertas tipos 1/2/3
  "nivelesRiesgo": [],         // 4 niveles A/B/C/D con descripción
  "usuarios": [
    { "id": "u1", "nombre": "María López", "rol": "cae-equipo-prl" },
    { "id": "u2", "nombre": "Carlos Ruiz", "rol": "cae-admin" }
  ]
}
```

Los documentos deben cubrir **todos** los estados del FIL state machine:
- `FIL-S03` — cargado, pendiente revisión
- `FIL-S04` — aprobado, con `fechaVencimiento` futura
- `FIL-S04` con vencimiento en <30 días (trigger de alerta tipo 1)
- `FIL-S05` — rechazado, con `motivoRechazo`
- `FIL-S06` — vencido, `fechaVencimiento` pasada
- `FIL-S07` — eliminado lógico, visible en histórico

Al menos 1 proveedor CUMPLE (semáforo verde) y 2 NO CUMPLE (semáforo rojo).

---

## Vistas a implementar

### Prioridad ALTA — implementar completas

#### P-03 Carga de documento (FIL-P01)
- Ruta: `/proveedores/:id/documentos/nuevo`
- Componente: `src/modules/documentos/pages/CargarDocumentoPage.tsx`
- Formulario con: selector de sujeto documental (7 v3.1), tipo de documento,
  archivo (input file simulado), vigencia, observaciones
- Subcomponente `SujetSelector.tsx` — muestra SUJ-D04/D06/D07 si el sujeto lo requiere
- Estados de resultado:
  - V-FIL-P01-ok → V-FIL-S03-ok (toast "Documento cargado, pendiente revisión")
  - V-FIL-G01-ERR → errores inline en campos (metadatos inválidos)
  - V-FIL-P02-WARN → Dialog de confirmación de duplicado

#### P-04 Revisión de documentos (FIL-G03)
- Ruta: `/documentos/:id/revisar`
- Componente: `src/modules/documentos/pages/RevisarDocumentoPage.tsx`
- Muestra: ficha del documento, estado actual (badge), botones Aprobar/Rechazar
- Aprobar → V-FIL-S04-ok (badge verde "Aprobado")
- Rechazar → Dialog con campo motivo obligatorio → V-FIL-G03-RECH
- V-FIL-G03-error si motivo vacío (validación inline)
- V-FIL-G03-ocr-block si estado=S02 (badge naranja, botones deshabilitados)

#### P-05 Semáforo de cumplimiento (OUT-O16)
- Ruta: `/proveedores/:id/cumplimiento`
- Componente: `src/modules/proveedores/pages/CumplimientoPage.tsx`
- Indicador visual (verde CUMPLE / rojo NO CUMPLE) con breakdown por sujeto
- Filtros por contratoId, trabajadorId, sujeto (los 7 v3.1)
- Views: V-OUT-O16-ok, V-OUT-O16-no-cumple, V-OUT-O16-partial, V-FIL-S04-warning
- Lista de documentos faltantes con CTA "Subir" precargado

#### P-06 Dashboard de alertas (AL-V01)
- Ruta: `/alertas`
- Componente: `src/modules/alertas/pages/AlertasPage.tsx` (ya existe — ampliar)
- Tabla con badges por tipo: 1=amarillo POR VENCER, 2=naranja AUSENTE, 3=rojo CADUCADO
- Filtros por tipo, sujeto, proveedor
- Views: V-AL-V01-ok, V-AL-V01-filter, detalle por tipo

#### P-09 Histórico de versiones (OUT-O07)
- Ruta: `/documentos/:id/versiones`
- Componente: `src/modules/documentos/pages/HistorialVersionesPage.tsx`
- Tabla de versiones con estado, fechas, actor, motivo rechazo
- Versiones FIL-S07 con badge "Eliminado lógico" y sin botón descarga

### Prioridad MEDIA — implementar funcionales

#### P-01 Nivel de riesgo (RK-D01)
- En `ProveedorDetailPage.tsx`: sección de nivel de riesgo con herencia y botón ajuste

#### P-08 Cambio de nivel de riesgo (OUT-O12)
- Modal en `ProveedorDetailPage`: selector de nivel, campo motivo obligatorio
- Errores: V-OUT-O12-same-level (inline), V-OUT-O12-validation-error, V-OUT-O12-retroactive-attempt

#### P-14 Matriz normativa (OUT-O17)
- Ruta: `/maestros/matriz-normativa`
- Tabla 48×7 con flags OB/OP/NA, filtro por escenario y sujeto

### Prioridad BAJA — stubs navegables

**P-11 Escenario CAE** — marcar con banner ⚠ "Pendiente confirmación cliente",
UI deshabilitada con tooltip explicativo.

**P-10 Carga masiva** — página stub con aviso "Q48 pendiente".

---

## Reglas de implementación

### Servicio de documentos (patrón de swappabilidad)

```ts
// src/modules/documentos/services/documentosApi.ts
import { http } from '../../shared/services/mock';

export const documentosApi = {
  list: (proveedorId: number, params?: DocumentosFiltros) =>
    http.get<CaeDocumentoRead[]>(`/bff/api/v1/documentos`, { params }),

  get: (id: number) =>
    http.get<CaeDocumentoRead>(`/bff/api/v1/documentos/${id}`),

  upload: (proveedorId: number, payload: DocumentoUploadPayload) =>
    http.post<CaeDocumentoRead>(`/bff/api/v1/documentos`, payload),

  aprobar: (id: number) =>
    http.patch(`/bff/api/v1/documentos/${id}`, { accion: 'aprobar' }),

  rechazar: (id: number, motivo: string) =>
    http.patch(`/bff/api/v1/documentos/${id}`, { accion: 'rechazar', motivo }),

  versiones: (id: number) =>
    http.get(`/bff/api/v1/documentos/${id}/versiones`),
};
```

Cuando `VITE_MOCK_MODE=true`, el mockClient.ts intercepta estas llamadas y resuelve
desde db.json. Cuando sea false, el http.ts real llama al BFF sin cambiar nada en
los componentes.

### Estados y badges

```ts
const ESTADO_CONFIG = {
  'CARGADO':      { label: 'Pendiente revisión',   color: 'blue' },   // FIL-S03
  'APROBADO':     { label: 'Aprobado',              color: 'green' },  // FIL-S04
  'RECHAZADO':    { label: 'Rechazado',             color: 'red' },    // FIL-S05
  'VENCIDO':      { label: 'Vencido — INVÁLIDO',   color: 'red' },    // FIL-S06
  'ELIMINADO':    { label: 'Eliminado lógico',      color: 'gray' },   // FIL-S07
  'OCR_PENDIENTE':{ label: 'Pendiente OCR',         color: 'orange' }, // FIL-S02
} as const;
```

### Mensajes de error exactos (del spec)

Usar los literales de las vistas:
- `"El motivo de rechazo es obligatorio"` — V-FIL-G03-error
- `"El nivel de riesgo seleccionado es igual al actual"` — V-OUT-O12-same-level
- `"Solo se permiten PDF, DOCX, JPG, PNG"` — V-FIL-P02-ERR FORMATO_NO_PERMITIDO
- `"Ya existe un documento idéntico para este proveedor/sujeto"` — V-FIL-P02-ERR DOCUMENTO_DUPLICADO
- `"El documento está pendiente de validación OCR"` — V-FIL-G03-ocr-block

### Sujetos v3.1

Los 3 sujetos nuevos (`trabajadorAutónomo`, `centroTrabajo`, `eventoCoordinacion`)
deben mostrar en el formulario de carga, cuando son seleccionados, un sub-selector
adicional (`SujetSelector`). Ver V-SUJ-D04-select, V-SUJ-D06-select, V-SUJ-D07-select.

### Roles y permisos en mock

El AuthProvider mock simula el rol del usuario. Usar `useAuth()` para:
- Mostrar/ocultar botones Aprobar/Rechazar (solo `cae-equipo-prl` y `cae-admin`)
- Mostrar/ocultar botón "Cambiar nivel de riesgo" (solo `cae-admin` y `cae-equipo-prl`)
- Proteger rutas de maestros (solo `cae-admin`)

### React Query

Usar `useQuery`/`useMutation` del patrón ya establecido en el proyecto.

---

## Archivos de referencia canónicos

Antes de implementar cualquier vista, leer:
- `paquete/assets/views/V-{NODO-ID}-{FLUJO}.md` — spec exacta de la vista
- `paquete/assets/processes/P-NN-*.md` — contexto del proceso
- `src/shared/services/cae.ts` — tipos TypeScript ya definidos (`CaeProveedorRead`, `CaeDocumentoRead`)
- `src/shared/services/http.ts` — patrón del cliente HTTP
- `src/modules/proveedores/pages/ProveedorDetailPage.tsx` — componente de referencia
- `src/components/ui/` — componentes disponibles (no crear nuevos primitivos)

---

## Estructura de carpetas nueva

```
src/
  shared/services/
    mock/
      db.json
      mockClient.ts
      index.ts
  modules/
    documentos/
      pages/
        CargarDocumentoPage.tsx
        RevisarDocumentoPage.tsx
        HistorialVersionesPage.tsx
      components/
        DocumentoEstadoBadge.tsx
        SujetSelector.tsx
        DocumentoFichaCard.tsx
    cumplimiento/
      pages/
        CumplimientoPage.tsx
      components/
        SemaforoCumplimiento.tsx
        DocumentoFaltanteItem.tsx
    maestros/           ← ampliar existente
      pages/
        MatrizNormativaPage.tsx
```

---

## Criterio de done

1. `npm run dev` arranca sin errores con `VITE_MOCK_MODE=true` en puerto 9090
   — sin BFF corriendo, sin Oracle, sin Azure AD
2. Flujo completo navegable: Alertas → clic en alerta → detalle proveedor →
   semáforo → subir documento → estado pendiente → revisar → aprobar/rechazar
3. Los mensajes de error literales de las vistas spec aparecen exactamente en la UI
4. Los 3 sujetos v3.1 muestran el sub-selector correcto en el formulario de carga
5. El badge de estado del documento usa los nombres exactos del dominio FIL-Sxx
6. P-11 muestra banner ⚠ con UI deshabilitada
7. El selector de rol (Técnico PRL / Admin CAE) permite cambiar el usuario mock
   y ver cómo cambian botones y permisos sin recargar

---

## Puntos clave de diseño

- **Demo-first**: el objetivo es explorar la interfaz, no conectar al BFF. Las rutas
  de API en el mockClient no necesitan coincidir exactamente con el BFF real.
- **Auth sin BFF**: `MockAuthProvider` hardcodea el usuario y expone un selector de
  rol en la UI para cambiar entre Técnico PRL y Admin CAE sin recargar.
- **db.json como fuente única**: cubre todos los estados FIL-S03→S07, semáforos
  verde/rojo, y los 7 sujetos v3.1. Datos en camelCase.
- **Mensajes literales del spec**: los textos de error vienen directamente de los
  76 archivos `V-*.md`.
- **Sin primitivos nuevos**: todo construido sobre los shadcn/ui components ya existentes.
- **Puerto 9090 aislado**: editar el bloque `server` existente en vite.config.ts;
  el mock corre independiente del stack real (8080/8081).

---

## Prompt de arranque — copiar en la siguiente sesión

```
Lee repos/webapp-cae-frontend-mock/GOAL-MOCK-3.1.md e implementa la maqueta visual.

Paso 0 — activar workstream aislado (hacer primero, antes de cualquier edit):
  /gsd-workstreams create mock-v3.1
  /gsd-workstreams switch mock-v3.1

Luego ejecutar en orden, una tarea /gsd-quick por bloque:
  /gsd-quick "MockAuthProvider + VITE_MOCK_MODE guard"
  /gsd-quick "vite.config.ts — cambiar port 8090→9090 en bloque server existente"
  /gsd-quick "src/shared/services/mock/ — db.json camelCase, mockClient.ts, index.ts"
  /gsd-quick "módulo documentos — CargarDocumentoPage + RevisarDocumentoPage + HistorialVersionesPage"
  /gsd-quick "módulo cumplimiento — CumplimientoPage + SemaforoCumplimiento"
  /gsd-quick "ampliar AlertasPage existente (P-06)"
  /gsd-quick "ampliar ProveedorDetailPage — nivel de riesgo + modal cambio (P-01, P-08)"
  /gsd-quick "MatrizNormativaPage + stubs P-10 y P-11"

Restricciones antes de editar cualquier archivo existente:
- Leer vite.config.ts completo — ya tiene bloque server con proxy /bff, no añadir uno nuevo.
- Leer src/shared/services/cae.ts antes de crear tipos para sujetos v3.1.
- Leer paquete/assets/processes/P-12-sujetos-nuevos-autonomo-centro-evento.md antes de SujetSelector.
- Leer el V-*.md correspondiente en paquete/assets/views/ antes de cada vista.

Verificación final: npm run dev arranca en http://localhost:9090 sin BFF, sin Oracle, sin Azure AD.
```
