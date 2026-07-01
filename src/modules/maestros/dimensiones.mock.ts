// Fuente única de mock data de dimensiones CAE, compartida entre:
//   - MatrizNormativaPage / MatrizNormativaTable (columnas dinámicas de la matriz)
//   - GestionDimensionesTab (CRUD de dimensiones en Maestros)
//
// Sigue el precedente de src/app/layout/GlobalSearch.mock.ts: mock data a nivel
// de módulo importado por varios consumidores, en vez de duplicar la constante.
// Cada vista mantiene su propio useState local inicializado desde aquí — no hay
// estado global ni Context de dominio.
//
// TODO: reemplazar con useQuery → GET /bff/dimensions (alias de GET /resource-types)

// ── Tipo compartido ──────────────────────────────────────────────────────────
//
// Tipo enriquecido que cubre los campos que necesita cada consumidor:
//   - id / label / protected  → usados por MatrizNormativaTable (interfaz Dimension)
//   - codigo / activo         → usados por GestionDimensionesTab
//
// `id` es un slug en español (ej. 'proveedores'). Es LOAD-BEARING: la matriz lo
// usa como clave del mapa DocumentoNormativo.dimensiones y de ESCENARIO_DELTAS.
// No cambiar sin migrar esos mapas.
//
// `codigo` es el código canónico en inglés del spec del arquitecto
// (openapi-documents-api.yaml → ResourceTypeDetail: SUPPLIER, WORKER, MACHINERY,
// CONTRACT). Es el valor que muestra la columna "Código" del tab de Maestros.
//
// Estructuralmente compatible con la interfaz `Dimension` de MatrizNormativaTable
// (que solo lee id/label/protected e ignora el resto).
export interface DimensionCAE {
  id: string
  codigo: string // código canónico en inglés (SUPPLIER | WORKER | MACHINERY | …) — readonly
  label: string // etiqueta visible en español — editable
  activo: boolean
  protected: boolean // true → dimensión base: no editable ni eliminable
}

// ── Datos iniciales ──────────────────────────────────────────────────────────
//
// Solo "Proveedor" va protegida (protected: true): es la única dimensión base
// que no se puede eliminar de la matriz ni editar/desactivar en el tab de
// Maestros. "Trabajador" y "Maquinaria" siguen siendo borrables/editables.
export const DIMENSIONES_INICIALES: DimensionCAE[] = [
  { id: 'proveedores', codigo: 'SUPPLIER', label: 'Proveedor', activo: true, protected: true },
  { id: 'trabajador', codigo: 'WORKER', label: 'Trabajador', activo: true, protected: false },
  { id: 'maquinaria', codigo: 'MACHINERY', label: 'Maquinaria', activo: true, protected: false },
]
