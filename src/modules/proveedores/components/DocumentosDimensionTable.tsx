import type { CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { Filter, MoreVertical, SearchX } from 'lucide-react'
import { PATHS } from '@app/routes/paths'
import type { TipoAsunto } from '@modules/documentos/pages/CargarDocumentoPage'
import type { TipoRecurso } from './EntidadesDimensionList'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

// ── Tipos ──────────────────────────────────────────────────────────────────────

// Requisito de la dimensión: obligatorio, opcional, no aplica o sin configurar.
// Mismo vocabulario que RequisitoValor de MatrizNormativaTable.
export type RequisitoValor = 'OB' | 'OP' | 'NA' | null

// Estados de documento en el contexto de la ficha del proveedor. Amplía el
// EstadoDocumento del gestor con FALTANTE (obligatorio sin subir), AVISO
// (aprobado pero próximo a caducar / ventana de renovación activa), DISPONIBLE
// (opcional sin cargar — el proveedor puede cargarlo, no penaliza) y NA_INFO
// (no aplica — fila solo informativa, sin acción).
export type EstadoDocFicha =
  | 'APROBADO'
  | 'PENDIENTE'
  | 'CADUCADO'
  | 'RECHAZADO'
  | 'FALTANTE' // OB sin cargar → incumplimiento
  | 'AVISO' // cargado, próximo a caducar
  | 'DISPONIBLE' // OP sin cargar → puede cargarlo, NO penaliza
  | 'NA_INFO' // NA → solo informativo, sin acción

export interface DocumentoFicha {
  id: string // documentId si existe; 'slot-<slug>' si no hay doc cargado
  documentTypeId: string // PK del catálogo de tipos (correlación con la matriz)
  documentTypeSlug: string // slug kebab-case (ej. 'medical-fitness-certificate')
  documentTypeName: string // nombre legible del tipo (proviene del catálogo)
  codigo: string // código de negocio (ej. 'DOC-TRB-001')
  descripcion?: string // subtexto (alerta, info adicional)
  requisito: RequisitoValor
  estado: EstadoDocFicha
  fechaVencimiento: string | null // 'YYYY-MM-DD' o null
  diasRestantes: number | null
}

export interface DocumentosDimensionTableProps {
  dimensionLabel: string
  documentos: DocumentoFicha[]
  totalEnDimension?: number // para "Mostrando X-Y de N"
  // resourceType de la dimensión activa: determina el tipoAsunto de la carga.
  // Opcional para no romper stories que solo muestran la tabla sin acción de carga.
  resourceType?: TipoRecurso
  // Contexto del proveedor propietario, propagado al formulario de carga.
  proveedorId?: string
  proveedorNombre?: string
  proveedorNivelRiesgo?: NivelRiesgo
  // Callback de "CARGAR" por fila. Sin él, el botón CARGAR queda inactivo (no-op),
  // igual que hoy — así las stories existentes no cambian de comportamiento.
  onCargar?: (doc: DocumentoFicha, contexto: { tipoAsunto: TipoAsunto }) => void
}

// Nivel de riesgo del proveedor, alineado con el resto de la ficha.
type NivelRiesgo = 'A' | 'B' | 'C' | 'D'

// resourceType de la dimensión → tipoAsunto del formulario de carga. Mismo
// mapeo conceptual que ICONOS_RECURSO en FichaProveedorHeader. SUPPLIER (flat)
// mapea a 'proveedor'; las multi-entidad a su asunto correspondiente.
const RESOURCE_TO_ASUNTO: Record<string, TipoAsunto> = {
  SUPPLIER: 'proveedor',
  WORKER: 'trabajador',
  MACHINERY: 'maquinaria',
}

// ── Configuración visual ──────────────────────────────────────────────────────

// Paleta de badges de estado. APROBADO/CADUCADO/PENDIENTE/RECHAZADO alineados
// con estadoBadgeCls de GestorDocumentosTable; FALTANTE y AVISO son específicos
// de la ficha (incumplimiento crítico / próximo vencimiento).
const estadoBadgeCls: Record<EstadoDocFicha, string> = {
  APROBADO: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  PENDIENTE: 'bg-purple-100 text-purple-700 border-purple-200',
  CADUCADO: 'bg-gray-800 text-white border-transparent',
  RECHAZADO: 'bg-destructive text-destructive-foreground border-transparent',
  FALTANTE: 'bg-rose-100 text-rose-700 border-rose-200',
  AVISO: 'bg-warning/15 text-warning-foreground border-warning/30',
  DISPONIBLE: 'bg-sky-100 text-sky-700 border-sky-200', // azul "acción opcional"
  NA_INFO: 'bg-muted text-muted-foreground border-transparent',
}

// Acción de la fila. El badge de ESTADO ya comunica la situación, así que la
// columna se reduce a dos casos: consultar el documento ya aprobado (VER) o
// cargar uno (CARGAR) para cualquier otro estado accionable. NA_INFO no acciona.
function accionTexto(estado: EstadoDocFicha): string | null {
  if (estado === 'NA_INFO') return null
  if (estado === 'APROBADO') return 'VER'
  return 'CARGAR' // FALTANTE, CADUCADO, PENDIENTE, RECHAZADO, DISPONIBLE, AVISO
}

// Etiqueta y estilo del requisito (OB/OP/NA) visible en la columna nombre.
// Colores alineados con RequisitoCell de MatrizNormativaTable: OB verde,
// OP ámbar, NA muted (sin fondo).
const requisitoLabel: Record<'OB' | 'OP' | 'NA', string> = {
  OB: 'Obligatorio',
  OP: 'Opcional',
  NA: 'No aplica',
}

const requisitoStyle: Record<'OB' | 'OP' | 'NA', CSSProperties> = {
  OB: { backgroundColor: '#dcfce7', borderColor: '#bbf7d0', color: '#166534' },
  OP: { backgroundColor: '#fef9c3', borderColor: '#fde68a', color: '#92400e' },
  NA: { backgroundColor: 'transparent', borderColor: 'transparent' },
}

function formatFecha(fecha: string | null): string {
  if (!fecha) return '--/--/----'
  const [y, m, d] = fecha.split('-')
  return `${d}/${m}/${y}`
}

// Color de la fecha: caducada (días <=0) en rose, próxima a vencer (<=30) en
// warning, resto neutro.
function fechaCls(dias: number | null): string {
  if (dias === null) return 'text-muted-foreground'
  if (dias <= 0) return 'text-rose-600'
  if (dias <= 30) return 'text-warning'
  return 'text-foreground'
}

// ── Componente ────────────────────────────────────────────────────────────────

export function DocumentosDimensionTable({
  dimensionLabel,
  documentos,
  totalEnDimension,
  resourceType,
  onCargar,
}: DocumentosDimensionTableProps) {
  const navigate = useNavigate()
  // tipoAsunto de la dimensión activa (si se conoce el resourceType).
  const tipoAsunto = resourceType ? RESOURCE_TO_ASUNTO[resourceType] : undefined
  const total = totalEnDimension ?? documentos.length
  const aprobados = documentos.filter((d) => d.estado === 'APROBADO').length
  const avisos = documentos.filter((d) => d.estado === 'AVISO').length
  // OP sin cargar: el proveedor puede cargarlos, no penalizan.
  const disponibles = documentos.filter((d) => d.estado === 'DISPONIBLE').length
  // "Acciones requeridas": documentos que exigen intervención del usuario.
  // DISPONIBLE y NA_INFO quedan excluidos: no son incumplimientos.
  const accionesRequeridas = documentos.filter((d) =>
    ['FALTANTE', 'CADUCADO', 'RECHAZADO', 'PENDIENTE'].includes(d.estado),
  ).length

  return (
    <Card className="overflow-hidden p-0">
      {/* Header del card */}
      <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
        <div>
          <h3 className="text-base font-semibold">Documentación: {dimensionLabel}</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Listado de {total} {total === 1 ? 'documento' : 'documentos'} en la matriz para el ciclo
            activo.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Filter className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="text-xs font-semibold uppercase tracking-wide">
              Nombre del Documento
            </TableHead>
            <TableHead className="text-xs font-semibold uppercase tracking-wide">Estado</TableHead>
            <TableHead className="text-xs font-semibold uppercase tracking-wide">
              Fecha de Vencimiento
            </TableHead>
            <TableHead className="text-right text-xs font-semibold uppercase tracking-wide">
              Acciones
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {documentos.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="py-16 text-center">
                <div className="flex flex-col items-center gap-3 text-muted-foreground">
                  <SearchX className="h-10 w-10 opacity-40" />
                  <div>
                    <p className="font-medium text-foreground">
                      Sin documentos para esta dimensión
                    </p>
                    <p className="mt-0.5 text-sm">
                      No hay documentos requeridos configurados para {dimensionLabel}.
                    </p>
                  </div>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            documentos.map((doc) => {
              // Una fila destaca como error crítico cuando es un obligatorio
              // ausente (borde izquierdo rose) para guiar la atención.
              const critico = doc.estado === 'FALTANTE' && doc.requisito === 'OB'
              const accion = accionTexto(doc.estado)
              return (
                <TableRow
                  key={doc.id}
                  className={cn(
                    'hover:bg-muted/20',
                    critico && 'border-l-4 border-l-rose-500 bg-rose-50/40',
                    doc.estado === 'NA_INFO' && 'opacity-60',
                  )}
                >
                  <TableCell>
                    <p className="font-medium leading-tight">{doc.documentTypeName}</p>
                    <p className="text-xs text-muted-foreground">{doc.codigo}</p>
                    {doc.requisito && (
                      <span
                        className="mt-1 inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                        style={requisitoStyle[doc.requisito]}
                      >
                        {requisitoLabel[doc.requisito]}
                      </span>
                    )}
                    {doc.descripcion && (
                      <p
                        className={cn(
                          'mt-0.5 text-xs font-medium',
                          critico ? 'text-rose-600' : 'text-warning',
                        )}
                      >
                        {doc.descripcion}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn('text-xs font-semibold', estadoBadgeCls[doc.estado])}
                    >
                      {doc.estado}
                    </Badge>
                  </TableCell>
                  <TableCell
                    className={cn('text-sm font-medium', fechaCls(doc.diasRestantes))}
                  >
                    {formatFecha(doc.fechaVencimiento)}
                  </TableCell>
                  <TableCell className="text-right">
                    {accion && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs font-semibold uppercase tracking-wide text-foreground"
                        onClick={
                          accion === 'VER'
                            ? () => navigate(PATHS.DOCUMENTO_DETALLE.replace(':id', doc.id))
                            : onCargar && tipoAsunto
                              ? () => onCargar(doc, { tipoAsunto })
                              : undefined
                        }
                      >
                        {accion}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>

      {/* Footer: conteo + resumen por estado con dots */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-5 py-3 text-sm text-muted-foreground">
        <span>
          {documentos.length === 0
            ? 'No hay documentos para esta dimensión'
            : `Mostrando 1-${documentos.length} de ${total} elementos`}
        </span>
        {documentos.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              {aprobados} Aprobados
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-warning" />
              {avisos} Avisos
            </span>
            {disponibles > 0 && (
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
                {disponibles} Disponibles
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              {accionesRequeridas} Acciones Requeridas
            </span>
          </div>
        )}
      </div>
    </Card>
  )
}
