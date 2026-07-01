# Template: Vista "[Nombre de la vista]" — Requisitos de API

**Fecha:** YYYY-MM-DD
**Origen:** análisis de componentes `webapp-cae-frontend-mock` cruzado contra los OpenAPI del arquitecto
**Módulo:** `[modulo]` → ruta `[/ruta/de/la/vista]`
**APIs afectadas:** `openapi-documents-api.yaml` · `openapi-suppliers-api.yaml` (indicar cuál/cuáles)
**Estado:** Mock implementado — pendiente de alineación con arquitecto en gaps de API
**Flujo:** `frontend → ws-cae-bff → ws-cae-[service]-api`. El BFF agrega y traduce; el frontend no conoce tablas Oracle.

---

## 1. Descripción de la vista

[Descripción funcional en 3-5 frases: qué hace la vista, quién la usa, qué acciones permite.
Mencionar explícitamente los roles (`cae-admin` vs `cae-equipo-prl`) y el comportamiento
diferenciado (readOnly, acciones ocultas, etc.).]

**Implementación del mock:** `[Page].tsx` + `[Table/Component].tsx`.
[Breve descripción de cómo está implementado: dónde vive el estado, cómo se llaman los handlers,
qué hace "console.log" o "setState" en lugar de una llamada real al BFF.]

---

## 2. Componentes de la vista y su naturaleza

| Componente | Naturaleza | Dato que renderiza | Endpoint que lo alimenta |
|---|---|---|---|
| [Nombre del componente] | Estático / Dinámico / Admin-only | [Qué dato muestra] | `GET /ruta` ✅ existe / ⚠️ incompleto / ❌ no existe → GAP-N |
| Tabla "[nombre]" | Dinámico | Listado paginado de [entidad] | `GET /endpoint?page&size` ⚠️ sin filtros → GAP-1 |
| Filtro por "[campo]" | Dinámico | Selector / input de búsqueda | param `[name]` en `GET /endpoint` ❌ no existe → GAP-2 |
| KPI "[nombre]" | Dinámico | Contador / porcentaje | `GET /endpoint/summary` ❌ no existe → GAP-3 |
| Botón "[Acción]" (admin-only) | Admin-only | Crea / edita / elimina [entidad] | `POST/PUT/DELETE /endpoint` ✅ existe (body incompleto → GAP-4) |
| Acción "[Toggle/Power]" | Admin-only | Activa / desactiva [entidad] | `PATCH /endpoint/{id}/status` ❌ no existe → GAP-5 |
| Paginación server-side | Dinámico | `page`, `size`, `totalElements`, `totalPages` | Params de paginación en `GET /endpoint` ✅ |

---

## 3. Modelo de datos del frontend (mock) y mapeo a la API

### 3.1 `[InterfaceName]` (una fila / el objeto principal)

```ts
interface [InterfaceName] {
  campo1: string    // descripción
  campo2: number    // descripción
  campo3: boolean   // descripción
}
```

**Mapeo a la API del arquitecto:**

| Campo frontend | Origen API | Schema | Nota |
|---|---|---|---|
| `campo1` | `GET /endpoint` | `Schema.field1` | directo / ⚠️ mismatch de tipo / ❌ no existe → GAP-N |
| `campo2` | — | — | **no existe en el spec** → GAP-N |
| `campo3` | `GET /endpoint` | `Schema.field3` | boolean en spec vs 'S'/'N' en mock — BFF traduce |

> **Nota de convención:** [si hay mismatches de identificadores, formato de códigos, etc.]

### 3.2 [Otro tipo si aplica]

[Misma estructura]

---

## SECCIÓN 1 — Inventario de operaciones requeridas por la vista

| Operación que necesita la vista | ¿Existe en OpenAPI? | Ref. exacta | Firma actual | Diferencia vs. lo que necesita el frontend |
|---|---|---|---|---|
| **[Operación 1]** (p.ej. Cargar listado) | ✅ Parcial | `openapi-documents-api.yaml` → `GET /endpoint` (L[n]) | `GET /endpoint?page&size` → `Page[Entity]` | Faltan filtros `[campo1]`, `[campo2]` (GAP-1). Sin `sort` |
| **[Operación 2]** (p.ej. Buscar por texto) | ❌ No | — | — | No existe param `q` / `name` para búsqueda parcial (GAP-2) |
| **[Operación 3]** (p.ej. KPI resumen) | ❌ No | — | — | No existe endpoint summary (GAP-3) |
| **[Operación 4]** (p.ej. Crear entidad) | ✅ Parcial | `POST /endpoint` (L[n]) | Body `EntityRequest` → `201: Entity` | Body no acepta `[campoX]`, `[campoY]` (GAP-4) |
| **[Operación 5]** (p.ej. Toggle estado) | ❌ No | — | — | No existe endpoint de cambio de estado (GAP-5) |

---

## SECCIÓN 2 — GAP detallado por operación

### GAP-1: [Nombre del gap — ej. "Filtros en GET /endpoint"]

- **Estado**: 🔴 Bloqueante / 🟡 Alta / 🟢 Media
- **Problema**: [Descripción concisa del gap: qué espera el frontend vs. qué ofrece el spec.
  Mencionar qué funcionalidad de la UI queda sin backend.]
- **Endpoint propuesto**:
  ```
  GET /endpoint?param1={value}&param2={value}&page={n}&size={n}&sort={field,dir}
  ```
- **Contrato propuesto** (query params):
  - `param1` (string, opcional) — [descripción]
  - `param2` (boolean, opcional) — [descripción]
  - `page` (integer, 0-based, default 0)
  - `size` (integer, 1..100, default 20)
  - `sort` (string, ej. `name,asc`)
- **Schema propuesto** (si hay campos nuevos en el response):
  ```yaml
  NuevoSchema:
    type: object
    properties:
      campo1: { type: string, example: "valor realista del dominio CAE" }
      campo2: { type: boolean, default: false }
      campo3: { type: integer, nullable: true, example: 365 }
  ```
- **Ejemplo request**:
  ```
  GET /api/v1/endpoint?param1=valor&page=0&size=20&sort=nombre,asc
  Authorization: Bearer <JWT nominal propagado por BFF>
  ```
- **Ejemplo response 200**:
  ```json
  {
    "content": [
      {
        "id": "ent-001",
        "nombre": "Valor realista del dominio CAE",
        "campo2": true,
        "campo3": 365
      }
    ],
    "totalElements": 48,
    "totalPages": 3,
    "page": 0,
    "size": 20
  }
  ```
- **Ejemplo response de error** (el más probable):
  ```json
  {
    "type": "https://cae.ontime.es/errors/[error-code]",
    "title": "[título HTTP]",
    "status": [código],
    "detail": "[mensaje realista]",
    "instance": "/api/v1/endpoint",
    "errorCode": "CAE-[DOMINIO]-[TIPO]",
    "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
  }
  ```
- **Puente temporal** (si existe alternativa degradada): [descripción de cómo la UI puede
  funcionar de forma degradada mientras no existe el endpoint. Si no hay puente viable, indicarlo.]
- **Decisión requerida del arquitecto** (solo si aplica): [pregunta concisa que requiere
  decisión de modelo de datos o negocio, no de implementación técnica.]

### GAP-2: [Nombre del gap]

[Misma estructura]

### GAP-N: [Nombre del gap]

[Misma estructura]

---

## SECCIÓN 3 — Endpoints existentes bien documentados (usables tal cual)

Estos endpoints ya existen en el spec y la vista puede consumirlos sin cambios.

### 3.A `GET /endpoint` — [descripción breve]

- **Firma real** (L[n]-[m]): `GET /endpoint?param` → `200: Schema[]`. [Descripción de params.]
- **Ejemplo request**:
  ```
  GET /api/v1/endpoint
  Authorization: Bearer <JWT nominal propagado por BFF>
  ```
- **Ejemplo response 200**:
  ```json
  [
    { "code": "VAL-A", "name": "Nombre realista", "description": "Descripción realista del dominio CAE." }
  ]
  ```
- **Nota de integración BFF**: [si hay algo que el BFF debe transformar o componer.]

### 3.B `POST /endpoint` — [descripción breve]

[Misma estructura]

---

## SECCIÓN 4 — Tabla resumen de GAPs

| # | Operación | Endpoint | Estado en OpenAPI | Prioridad | Bloqueante para |
|---|---|---|---|---|---|
| GAP-1 | [Operación] | `GET /endpoint?param1&param2` | ⚠️ Sin params | 🔴 Bloqueante | [Componente que lo necesita] |
| GAP-2 | [Operación] | `GET /endpoint?q=` | ❌ No existe | 🟡 Alta | [Componente que lo necesita] |
| GAP-3 | [Operación] | `GET /endpoint/summary` | ❌ No existe | 🟢 Media | KPI cards |
| GAP-4 | [Operación] | `POST /endpoint` (body extendido) | ⚠️ Body incompleto | 🔴 Bloqueante | Formulario de alta |
| GAP-5 | [Operación] | `PATCH /endpoint/{id}/status` | ❌ No existe | 🔴 Bloqueante | Toggle estado |

---

## SECCIÓN 5 — Preguntas pendientes para el arquitecto

1. **[Tema de la pregunta] (GAP-N)**: [Pregunta concisa que requiere decisión.
   Opciones si las hay. Recomendación si existe.]

2. **[Tema de la pregunta] (GAP-M)**: [Misma estructura.]

[Solo preguntas que requieren decisión de modelo de datos, semántica de negocio o alcance.
No preguntas técnicas de implementación que el equipo puede resolver solo.]

---

## Anexo — Estado de implementación en el mock

| Feature | Estado |
|---|---|
| [Feature 1] | ✅ Implementado |
| [Feature 2] | ✅ Implementado (hardcodeado — TODO: useQuery) |
| [Feature 3] | ⚠️ UI implementada, dato hardcodeado |
| [Feature 4] | ❌ Pendiente — stub / no implementado |
| Conexión real al BFF | ❌ Pendiente — todas las llamadas son `setState` + `toast` |
