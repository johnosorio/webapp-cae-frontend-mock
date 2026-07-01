import { useState } from 'react'
import { Archive, Info, Layers, ShieldCheck, TriangleAlert } from 'lucide-react'
import { useAuth } from '@app/providers/AuthProvider/useAuth'
import { Card } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  MatrizNormativaTable,
  type Dimension,
  type DocumentoNormativo,
  type RequisitoValor,
} from '../components/MatrizNormativaTable'
import { DIMENSIONES_INICIALES } from '../dimensiones.mock'

const ESCENARIOS_CAE = [
  { id: 'none', label: 'Sin escenario' },
  { id: 'SC-P01', label: 'SC-P01  Construcción con proyecto' },
  { id: 'SC-P02', label: 'SC-P02  Construcción sin proyecto' },
  { id: 'SC-P03', label: 'SC-P03  Empresario principal' },
  { id: 'SC-P04', label: 'SC-P04  Empresario titular' },
  { id: 'SC-P05', label: 'SC-P05  Centro ajeno' },
  { id: 'SC-P06', label: 'SC-P06  Titular sin trabajadores ONTIME' },
  { id: 'SC-P07', label: 'SC-P07  Cesión de equipos' },
] as const

// TODO: reemplazar con datos reales (GET /requirement-matrix?riskLevel=X&scenario=Y)
// Gap API: RequirementMatrixEntry no tiene campo scenario — alinear con arquitecto.
const ESCENARIO_DELTAS: Record<string, Record<number, Record<string, RequisitoValor>>> = {
  'SC-P01': {
    2: { trabajador: 'OB', maquinaria: 'OB' },
    4: { trabajador: 'OB' },
    5: { maquinaria: 'OB' },
  },
  'SC-P02': {
    5: { maquinaria: 'OB' },
  },
  'SC-P03': {
    1: { proveedores: 'OB' },
    3: { proveedores: 'OB', trabajador: 'OP' },
  },
  'SC-P07': {
    5: { proveedores: 'OB', maquinaria: 'OB' },
    1: { maquinaria: 'OP' },
  },
}

function aplicarEscenario(
  docs: DocumentoNormativo[],
  escenarioId: string,
): DocumentoNormativo[] {
  const delta = ESCENARIO_DELTAS[escenarioId]
  if (!delta) return docs
  return docs.map((doc) => {
    const docDelta = delta[doc.n]
    if (!docDelta) return doc
    return { ...doc, dimensiones: { ...doc.dimensiones, ...docDelta } }
  })
}

// TODO: reemplazar con useQuery (GET /risk-levels)
const NIVELES_RIESGO = [
  { id: 'A', label: 'A - Crítico' },
  { id: 'B', label: 'B - Alto' },
  { id: 'C', label: 'C - Medio' },
  { id: 'D', label: 'D - Bajo' },
]

// Dimensiones iniciales: DIMENSIONES_INICIALES se importa de ../dimensiones.mock
// (fuente única compartida con GestionDimensionesTab). El estado local de la
// página se tipa como Dimension[] porque la tabla y su callback onDimensionesChange
// operan sobre Dimension (las dimensiones creadas en el diálogo no llevan
// codigo/activo); DimensionCAE es estructuralmente asignable a Dimension.
// TODO: reemplazar con useQuery (GET /matrices/{nivelRiesgo}/documentos)
const DOCUMENTOS_INICIAL: DocumentoNormativo[] = [
  {
    n: 1,
    nombre: 'Declaración Responsable CAE',
    codigo: 'DOC-EP-001',
    dominio: 'Cumplimiento Corporativo',
    dimensiones: { proveedores: 'OB', trabajador: 'NA', maquinaria: null },
    bloqueaInicio: 'S',
    aprobacion: 'S',
    ocrOpt: 'N',
    renovacionDias: 365,
  },
  {
    n: 2,
    nombre: 'Evaluación de Riesgos',
    codigo: 'DOC-EP-005',
    dominio: 'Prevención de Riesgos',
    dimensiones: { proveedores: 'OB', trabajador: 'OP', maquinaria: 'OB' },
    bloqueaInicio: 'S',
    aprobacion: 'S',
    ocrOpt: 'S',
    renovacionDias: 730,
  },
  {
    n: 3,
    nombre: 'Planificación Preventiva',
    codigo: 'DOC-EP-007',
    dominio: 'Seguridad de Proyecto',
    dimensiones: { proveedores: 'OB', trabajador: null, maquinaria: null },
    bloqueaInicio: 'S',
    aprobacion: 'N',
    ocrOpt: 'N',
    renovacionDias: 730,
  },
  {
    n: 4,
    nombre: 'Aptitud Médica (PRL)',
    codigo: 'DOC-EP-012',
    dominio: 'Salud Personal',
    dimensiones: { proveedores: null, trabajador: 'OB', maquinaria: null },
    bloqueaInicio: 'S',
    aprobacion: 'S',
    ocrOpt: 'N',
    renovacionDias: 365,
  },
  {
    n: 5,
    nombre: 'Mantenimiento de Vehículo',
    codigo: 'DOC-EP-022',
    dominio: 'Gestión de Activos',
    dimensiones: { proveedores: null, trabajador: null, maquinaria: 'OB' },
    bloqueaInicio: 'N',
    aprobacion: 'N',
    ocrOpt: 'N',
    renovacionDias: 365,
  },
]

export function MatrizNormativaPage() {
  // Nivel de riesgo a nivel de página: gobierna KPIs + tabla. Al cambiar, el
  // BFF futuro devolverá otra matriz; aquí solo conservamos el estado.
  const { user } = useAuth()
  const isAdmin = user?.roles?.includes('cae-admin') ?? false

  const [nivelRiesgo, setNivelRiesgo] = useState('B')
  const [escenario, setEscenario] = useState('none')
  // Dimensiones dinámicas (columnas de la matriz). PROVEEDORES va protegida.
  const [dimensiones, setDimensiones] = useState<Dimension[]>(DIMENSIONES_INICIALES)
  // Paginación server-side simulada: el catálogo real (124 docs / 9 páginas) se
  // pagina contra el BFF; aquí solo conservamos el estado de navegación.
  const [paginaActual, setPaginaActual] = useState(1)
  const [filasPorPagina, setFilasPorPagina] = useState(15)
  // Catálogo de documentos editable en memoria. El alta de tipos documentales
  // (wizard) muta este estado; el guardado real irá contra el BFF futuro.
  const [documentos] = useState<DocumentoNormativo[]>(DOCUMENTOS_INICIAL)

  const documentosMostrados = escenario === 'none'
    ? documentos
    : aplicarEscenario(documentos, escenario)
  const escenarioLabel = escenario === 'none'
    ? undefined
    : ESCENARIOS_CAE.find((e) => e.id === escenario)?.label

  const handleGuardarMatriz = (
    requisitos: Record<number, Record<string, RequisitoValor>>,
    dimensiones: Dimension[],
    context: { nivelRiesgo: string; escenario: string },
  ) => {
    const entries = documentosMostrados.flatMap((doc) =>
      dimensiones.map((dim) => ({
        resourceType: dim.id,
        riskLevel: context.nivelRiesgo,
        documentType: doc.codigo,
        ...(context.escenario !== 'none' && { scenario: context.escenario }),
        required: (requisitos[doc.n]?.[dim.id] ?? null) === 'OB',
      }))
    )
    // TODO: PUT /requirement-matrix — conectar al BFF real
    // Gap API: RequirementMatrixEntry no tiene campo scenario — alinear con arquitecto
    console.log('[MatrizNormativa] PUT /requirement-matrix', {
      riskLevel: context.nivelRiesgo,
      ...(context.escenario !== 'none' && { scenario: context.escenario }),
      entries,
    })
  }

  return (
    <div className="space-y-6 p-6">
      {/* ── Banner modo administrador ────────────────────────────────────── */}
      {isAdmin && (
        <div className="flex items-center gap-3">
          <span className="bg-foreground px-2 py-0.5 text-xs font-bold text-background">
            MODO ADMINISTRADOR
          </span>
          <span className="text-xs text-muted-foreground">
            Haga clic en las celdas para editar
          </span>
        </div>
      )}

      {/* ── Header de página ─────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight text-foreground">
            Configuración de Matriz Normativa
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Gestione los requisitos documentales globales a través de dominios de negocio
            y tipos de entidad.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          {/* Selector de nivel de riesgo — gobierna KPIs + tabla */}
          <div className="flex items-center gap-2 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800">
            <TriangleAlert className="h-4 w-4 shrink-0" />
            <span className="text-xs font-medium uppercase tracking-wide">
              Nivel de riesgo:
            </span>
            <Select value={nivelRiesgo} onValueChange={setNivelRiesgo}>
              <SelectTrigger className="h-auto w-24 border-0 bg-transparent p-0 text-sm font-bold text-amber-800 shadow-none focus:ring-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {NIVELES_RIESGO.map((n) => (
                  <SelectItem key={n.id} value={n.id}>
                    {n.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Info className="h-4 w-4 shrink-0 opacity-70" />
          </div>
          <div className="flex items-center gap-2 rounded border border-blue-200 bg-blue-50 px-3 py-2 text-blue-800">
            <Layers className="h-4 w-4 shrink-0" />
            <span className="text-xs font-medium uppercase tracking-wide">
              Escenario:
            </span>
            <Select value={escenario} onValueChange={setEscenario}>
              <SelectTrigger className="h-auto w-44 border-0 bg-transparent p-0 text-sm font-bold text-blue-800 shadow-none focus:ring-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ESCENARIOS_CAE.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* ── KPI cards ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Total documentos
            </span>
            <Archive className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-3 text-4xl font-bold">124</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Obligatorios (OB)
            </span>
            <ShieldCheck className="h-5 w-5 text-destructive" />
          </div>
          <p className="mt-3 text-4xl font-bold">68</p>
          <p className="mt-1 text-sm text-muted-foreground">
            54.8% del total del catálogo
          </p>
        </Card>
      </div>

      {/* ── Tabla matriz ─────────────────────────────────────────────────── */}
      <MatrizNormativaTable
        key={`${nivelRiesgo}-${escenario}`}
        documentos={documentosMostrados}
        dimensiones={dimensiones}
        nivelRiesgo={nivelRiesgo}
        escenario={escenario}
        escenarioLabel={escenarioLabel}
        totalDocumentos={124}
        paginaActual={paginaActual}
        totalPaginas={9}
        filasPorPagina={filasPorPagina}
        onPaginaChange={setPaginaActual}
        onFilasPorPaginaChange={setFilasPorPagina}
        onDimensionesChange={setDimensiones}
        onGuardarMatriz={handleGuardarMatriz}
        readOnly={!isAdmin}
      />
    </div>
  )
}
