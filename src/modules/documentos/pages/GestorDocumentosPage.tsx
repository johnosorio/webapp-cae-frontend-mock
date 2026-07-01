import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PATHS } from '@app/routes/paths'
import { Filter } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  GestorDocumentosTable,
  type DocumentoListItem,
  type EstadoDocumento,
  type FiltrosDocumentos,
  type KpiDocumentos,
  type TipoSujeto,
} from '../components/GestorDocumentosTable'
import type { TipoAsunto } from './CargarDocumentoPage'

// El Gestor usa el vocabulario legacy `TipoSujeto` (empresa/persona/vehiculo);
// CargarDocumentoPage espera `TipoAsunto` (proveedor/trabajador/maquinaria).
// Este mapa traduce entre ambos al inyectar el contexto de carga por route state.
const MAPA_SUJETO_A_ASUNTO: Record<TipoSujeto, TipoAsunto> = {
  empresa: 'proveedor',
  persona: 'trabajador',
  vehiculo: 'maquinaria',
}

// TODO: reemplazar con useQuery → GET /bff/documents?page=&q=&estado=&sujeto=
const DOCUMENTOS_MOCK: DocumentoListItem[] = [
  {
    id: 'd01',
    nombre: 'TC2 - Seguridad Social',
    codigo: 'DOC-88219',
    tipo: 'Legal/Fiscal',
    sujetoNombre: 'Logistics Solutions SL',
    tipoSujeto: 'empresa',
    fechaVencimiento: '2024-05-15',
    estado: 'CADUCADO',
    nivelRiesgo: 'A',
  },
  {
    id: 'd02',
    nombre: 'Carnet de Conducir C+E',
    codigo: 'EMP-3342',
    tipo: 'Licencia',
    sujetoNombre: 'Carlos Gómez',
    tipoSujeto: 'persona',
    fechaVencimiento: '2026-09-12',
    estado: 'APROBADO',
    nivelRiesgo: 'B',
  },
  {
    id: 'd03',
    nombre: 'Certificado ITV',
    codigo: 'VEH-1192',
    tipo: 'Técnico',
    sujetoNombre: 'IVECO 440 (5512-KLM)',
    tipoSujeto: 'vehiculo',
    fechaVencimiento: '2025-01-01',
    estado: 'PENDIENTE',
    nivelRiesgo: 'C',
  },
  {
    id: 'd04',
    nombre: 'Póliza de Seguro',
    codigo: 'DOC-77120',
    tipo: 'Seguro',
    sujetoNombre: 'Transportes Rápidos SA',
    tipoSujeto: 'empresa',
    fechaVencimiento: '2024-06-03',
    estado: 'RECHAZADO',
    nivelRiesgo: 'A',
  },
  {
    id: 'd05',
    nombre: 'Reconocimiento Médico',
    codigo: 'EMP-9901',
    tipo: 'Salud',
    sujetoNombre: 'Lucía Martínez',
    tipoSujeto: 'persona',
    fechaVencimiento: '2024-05-10',
    estado: 'CADUCADO',
    nivelRiesgo: 'B',
  },
  {
    id: 'd06',
    nombre: 'Plan de Prevención de Riesgos',
    codigo: 'DOC-12001',
    tipo: 'Legal/Fiscal',
    sujetoNombre: 'Obras Norte S.A.',
    tipoSujeto: 'empresa',
    fechaVencimiento: '2026-12-31',
    estado: 'APROBADO',
    nivelRiesgo: 'B',
  },
  {
    id: 'd07',
    nombre: 'Revisión Técnica Vehículo',
    codigo: 'VEH-4400',
    tipo: 'Técnico',
    sujetoNombre: 'VOLVO FH16 (1234-BBB)',
    tipoSujeto: 'vehiculo',
    fechaVencimiento: '2024-11-30',
    estado: 'CADUCADO',
    nivelRiesgo: 'C',
  },
  {
    id: 'd08',
    nombre: 'Certificado de Antecedentes',
    codigo: 'EMP-0077',
    tipo: 'Legal/Fiscal',
    sujetoNombre: 'Pedro López',
    tipoSujeto: 'persona',
    fechaVencimiento: '2026-03-15',
    estado: 'APROBADO',
    nivelRiesgo: 'D',
  },
]

const KPI_MOCK: KpiDocumentos = {
  total: 2841,
  caducados: 42,
  pendientesRevision: 156,
  proximosVencer: 89,
}

const ESTADO_LABEL: Record<string, string> = {
  CADUCADO: 'Caducados',
  APROBADO: 'Aprobados',
  PENDIENTE: 'Pendientes',
  RECHAZADO: 'Rechazados',
}

const PAGE_SIZE = 5

// Mapa dimensión (combo de filtro) → `tipoSujeto` de la fila.
// La opción "contrato" no tiene equivalente en el mock actual (no hay filas con
// resourceType CONTRACT), así que filtrar por ella no devuelve resultados hoy — es
// una opción preparada para cuando existan documentos de contrato.
const DIMENSION_A_SUJETO: Record<string, TipoSujeto | undefined> = {
  proveedor: 'empresa',
  trabajador: 'persona',
  maquinaria: 'vehiculo',
  contrato: undefined,
}

function applyFiltros(
  items: DocumentoListItem[],
  filtros: FiltrosDocumentos,
): DocumentoListItem[] {
  return items.filter((d) => {
    // Búsqueda general: nombre o código del documento.
    const texto = filtros.texto.toLowerCase()
    if (
      texto &&
      !d.nombre.toLowerCase().includes(texto) &&
      !d.codigo.toLowerCase().includes(texto)
    ) {
      return false
    }
    if (filtros.estado && d.estado !== filtros.estado) return false

    // Dimensión: se compara contra `tipoSujeto` vía el mapa. "contrato" no casa con
    // ninguna fila del mock (sujetoDestino = undefined) → 0 resultados esperado.
    if (filtros.dimension) {
      const sujetoDestino = DIMENSION_A_SUJETO[filtros.dimension]
      if (sujetoDestino !== d.tipoSujeto) return false
    }

    // Tipo documental: coincidencia exacta con el campo `tipo`.
    if (filtros.tipoDocumental && d.tipo !== filtros.tipoDocumental) return false

    // Proveedor: búsqueda parcial case-insensitive sobre el nombre del sujeto.
    // Es distinta de la búsqueda general (que mira nombre/código del documento).
    if (
      filtros.proveedor &&
      !d.sujetoNombre.toLowerCase().includes(filtros.proveedor.toLowerCase())
    ) {
      return false
    }

    // Nivel de riesgo: exacto. Las filas sin nivelRiesgo quedan excluidas si se filtra.
    if (filtros.nivelRiesgo && d.nivelRiesgo !== filtros.nivelRiesgo) return false

    // Rango de fecha de vencimiento: cada extremo es opcional e independiente.
    // Comparación lexicográfica válida porque el formato es 'YYYY-MM-DD'.
    if (filtros.vencDesde && d.fechaVencimiento < filtros.vencDesde) return false
    if (filtros.vencHasta && d.fechaVencimiento > filtros.vencHasta) return false

    return true
  })
}

// Estado de filtros "vacío" — base sobre la que se aplican los prefiltros de URL.
const FILTROS_VACIOS: FiltrosDocumentos = {
  texto: '',
  estado: '',
  dimension: '',
  tipoDocumental: '',
  proveedor: '',
  nivelRiesgo: '',
  vencDesde: '',
  vencHasta: '',
}

// Normaliza el prefiltro ?resourceType= a la dimensión del combo. Acepta tanto los
// códigos del spec (SUPPLIER/WORKER/MACHINERY/CONTRACT) como el vocabulario del combo
// (proveedor/trabajador/maquinaria/contrato). Devuelve '' si no reconoce el valor.
const RESOURCE_TYPE_A_DIMENSION: Record<string, string> = {
  supplier: 'proveedor',
  worker: 'trabajador',
  machinery: 'maquinaria',
  contract: 'contrato',
  proveedor: 'proveedor',
  trabajador: 'trabajador',
  maquinaria: 'maquinaria',
  contrato: 'contrato',
}

function normalizarResourceType(raw: string): string {
  return RESOURCE_TYPE_A_DIMENSION[raw.toLowerCase()] ?? ''
}

export function GestorDocumentosPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Pre-filtros via URL: ?estado=CADUCADO (desde "Cola de Revisión"),
  // ?q=<texto> (búsqueda global) y ?resourceType=<dimensión> (navegación por dimensión).
  const estadoInicial = (searchParams.get('estado') ?? '').toUpperCase() as EstadoDocumento | ''
  const qInicial = searchParams.get('q') ?? ''
  const dimensionInicial = normalizarResourceType(searchParams.get('resourceType') ?? '')

  const [filtros, setFiltros] = useState<FiltrosDocumentos>({
    ...FILTROS_VACIOS,
    texto: qInicial,
    estado: estadoInicial,
    dimension: dimensionInicial,
  })
  const [paginaActual, setPaginaActual] = useState(1)

  // /documentos y /documentos?estado=CADUCADO resuelven a la MISMA ruta, así que
  // React Router no desmonta esta página al navegar entre "Documentos" y "Alertas"
  // en el sidebar. El estado inicial de useState no se reejecuta en esa navegación
  // soft: hay que sincronizar los filtros con los search params cuando cambian.
  // Como handleBuscar (filtrado manual de la tabla) no modifica la URL, este efecto
  // solo se dispara al navegar, no en cada interacción con los filtros de la tabla.
  useEffect(() => {
    setFiltros({
      ...FILTROS_VACIOS,
      texto: qInicial,
      estado: estadoInicial,
      dimension: dimensionInicial,
    })
    setPaginaActual(1)
  }, [estadoInicial, qInicial, dimensionInicial])

  const filtrados = applyFiltros(DOCUMENTOS_MOCK, filtros)
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE))
  const pagina = Math.min(paginaActual, totalPaginas)
  const documentosPagina = filtrados.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE)

  function handleBuscar(f: FiltrosDocumentos) {
    setFiltros(f)
    setPaginaActual(1)
  }

  const filtroActivoBadge =
    estadoInicial && !filtros.estado
      ? undefined
      : filtros.estado
        ? ESTADO_LABEL[filtros.estado]
        : undefined

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Cabecera */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <nav className="mb-1 flex items-center gap-1 text-sm text-muted-foreground">
            <span>Documentación</span>
            <span>›</span>
            <span className="font-medium text-foreground">Gestor de Documentos</span>
          </nav>
          <h1 className="text-3xl font-bold">Gestor de Documentos</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Administre y supervise la validez de toda la documentación corporativa, de empleados y
            de flota en un repositorio centralizado.
          </p>
        </div>
        {filtroActivoBadge && (
          <Badge
            variant="outline"
            className="mt-2 shrink-0 border-rose-200 bg-rose-50 text-rose-700"
          >
            <Filter className="mr-1 h-3 w-3" />
            Filtro Activo: {filtroActivoBadge}
          </Badge>
        )}
      </div>

      {/* Tabla con filtros + KPIs */}
      <GestorDocumentosTable
        documentos={documentosPagina}
        total={filtrados.length}
        paginaActual={pagina}
        totalPaginas={totalPaginas}
        filtroTexto={filtros.texto}
        filtroEstado={filtros.estado}
        filtroDimension={filtros.dimension}
        filtroTipoDocumental={filtros.tipoDocumental}
        filtroProveedor={filtros.proveedor}
        filtroNivelRiesgo={filtros.nivelRiesgo}
        filtroVencDesde={filtros.vencDesde}
        filtroVencHasta={filtros.vencHasta}
        kpis={KPI_MOCK}
        onBuscar={handleBuscar}
        onPaginaChange={setPaginaActual}
        onVerDetalle={(id) => navigate(PATHS.DOCUMENTO_DETALLE.replace(':id', id))}
        onCargarNuevaVersion={(doc) =>
          navigate(PATHS.CARGAR_DOCUMENTO_STANDALONE, {
            // Contexto parcial: la fila no expone IDs de proveedor/entidad, solo
            // nombres. Sin `proveedorId`/`entidadId`, los combobox siguen editables
            // en CargarDocumentoPage — no hay ID que los fije.
            state: {
              contexto: {
                tipoAsunto: MAPA_SUJETO_A_ASUNTO[doc.tipoSujeto],
                entidadNombre: doc.sujetoNombre,
                tipoDocumentalNombre: doc.tipo,
              },
            },
          })
        }
      />
    </div>
  )
}
