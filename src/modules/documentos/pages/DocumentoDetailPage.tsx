import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  FileArchive,
  RotateCcw,
  UploadCloud,
  XCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { useAuth } from '@app/providers/AuthProvider/useAuth'
import { PATHS } from '@app/routes/paths'
import type { ContextoCarga, NivelRiesgo, TipoAsunto } from './CargarDocumentoPage'

// ── Tipos ──────────────────────────────────────────────────────────────────────

export type EstadoDocDetalle =
  | 'APROBADO'
  | 'PENDIENTE'
  | 'RECHAZADO'
  | 'CADUCADO'
  | 'AVISO'
  | 'FALTANTE'
export type TipoSujetoDetalle = 'Trabajador' | 'Maquinaria' | 'Empresa'
export type TipoContenido = 'pdf' | 'no-previsualizable' | 'cargando' | 'error'

export interface VersionDocumento {
  version: string
  estado: EstadoDocDetalle
  fecha: string
  origenCarga: 'usuario' | 'api'
  autor: string | null // null si fue API
  esActiva: boolean
  revisor?: string // quién aprobó/rechazó
  fechaRevision?: string // cuándo se revisó
  motivoVersion?: string // motivo si fue RECHAZADO
}

/**
 * Par clave/valor flexible para el sidebar de información.
 * Permite metadatos sin etiqueta (solo valor) y aplicar estilos por flag,
 * en lugar de campos fijos acoplados al layout.
 */
export interface MetadatoPar {
  key?: string // si undefined → mostrar solo el valor (sin etiqueta a la izquierda)
  value: string
  mono?: boolean // si true → aplicar font-mono al valor
  vigencia?: boolean // si true → aplicar clasificarVigencia al valor (usa estado y validoHasta del doc)
}

export interface DocumentoDetalle {
  id: string
  codigo: string
  tipoDocumento: string
  tipoRequiereAprobacion: 'S' | 'N'
  estado: EstadoDocDetalle
  sujetoNombre: string
  tipoSujeto: TipoSujetoDetalle
  // ID de la entidad (trabajador/maquinaria/empresa) a la que pertenece el documento.
  // Alineado con DocumentSummary.resourceId del spec (openapi-documents-api.yaml).
  entidadId: string
  // Slug del tipo documental. Alineado con DocumentSummary.documentType del spec.
  // El backend infiere el versionado de la tripleta (tipoAsunto, entidadId, tipoDocumentalSlug).
  tipoDocumentalSlug: string
  contratista: string
  // ID del proveedor propietario. Alineado con DocumentSummary.supplierId del spec.
  // Opcional: no todos los flujos de detalle lo tienen resuelto.
  proveedorId?: string
  // Nivel de riesgo heredado de la entidad; opcional porque no siempre aplica.
  nivelRiesgo?: NivelRiesgo
  origenCarga: 'usuario' | 'api'
  subidoPor: string | null // null cuando origenCarga === 'api'
  versionActual: string
  nombreArchivo: string
  tipoContenido: TipoContenido
  metadatos: MetadatoPar[]
  historialVersiones: VersionDocumento[]
  motivoRechazo?: string
  revisorRechazo?: string
}

export interface DocumentoDetailPageProps {
  doc?: DocumentoDetalle
  isAdmin?: boolean
  defaultModal?: 'aprobar' | 'rechazar' | null
}

// ── Configuración visual ──────────────────────────────────────────────────────

const estadoBadgeCls: Record<EstadoDocDetalle, string> = {
  CADUCADO: 'bg-rose-100 text-rose-700 border-rose-200',
  APROBADO: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  PENDIENTE: 'bg-slate-100 text-slate-600 border-slate-200',
  RECHAZADO: 'bg-destructive text-destructive-foreground border-transparent',
  AVISO: 'bg-amber-50 text-amber-700 border-amber-200',
  FALTANTE: 'bg-rose-100 text-rose-700 border-rose-200',
}

const SUGERENCIAS_RECHAZO = ['FECHA VENCIDA', 'ILEGIBLE', 'FIRMA FALTANTE']

// Esta vista usa un vocabulario propio para el tipo de sujeto (capitalizado),
// distinto del `TipoAsunto` de carga. Mapeamos al vocabulario de CargarDocumentoPage
// para construir el `ContextoCarga` al navegar a "Cargar nueva versión".
const MAPA_TIPO_SUJETO_A_ASUNTO: Record<TipoSujetoDetalle, TipoAsunto> = {
  Empresa: 'proveedor',
  Trabajador: 'trabajador',
  Maquinaria: 'maquinaria',
}

const HOY_SIMULADO = new Date('2026-06-30')
const MS_POR_DIA = 1000 * 60 * 60 * 24

function parseFecha(fecha: string): Date | null {
  const [d, m, y] = fecha.split('/')
  if (!d || !m || !y) return null
  return new Date(Number(y), Number(m) - 1, Number(d))
}

function clasificarVigencia(estado: EstadoDocDetalle, validoHasta: string | null | undefined): string {
  if (estado === 'CADUCADO') return 'text-rose-600 font-semibold'
  if (!validoHasta) return 'text-foreground'
  const fecha = parseFecha(validoHasta)
  if (!fecha) return 'text-foreground'
  const dias = Math.round((fecha.getTime() - HOY_SIMULADO.getTime()) / MS_POR_DIA)
  if (dias < 0) return 'text-rose-600 font-semibold'
  if (dias <= 30) return 'text-amber-600 font-semibold'
  return 'text-foreground'
}

// ── Hook auth ───────────────────────────────────────────────────────────────────

function useIsAdmin(override?: boolean): boolean {
  let fromCtx = false
  try {
    const { user } = useAuth()
    fromCtx = user?.roles?.includes('cae-admin') ?? false
  } catch {
    fromCtx = false
  }
  return override ?? fromCtx
}

// ── Mock data ────────────────────────────────────────────────────────────────

// TODO: reemplazar con useQuery
export const DOCUMENTO_MOCK_BASE: DocumentoDetalle = {
  id: 'DOC-EP-001',
  codigo: 'DOC-EP-001',
  tipoDocumento: 'Certificado de Aptitud Médica',
  tipoRequiereAprobacion: 'S',
  estado: 'PENDIENTE',
  sujetoNombre: 'Juan García Pérez',
  tipoSujeto: 'Trabajador',
  entidadId: 'W-001',
  tipoDocumentalSlug: 'medical-fitness-certificate',
  contratista: 'Construcciones Levante S.A.',
  proveedorId: 'p03',
  nivelRiesgo: 'B',
  origenCarga: 'usuario',
  subidoPor: 'María López',
  versionActual: 'v2',
  nombreArchivo: 'Certificado_Aptitud_Medica_v2.pdf',
  tipoContenido: 'pdf',
  metadatos: [
    { key: 'Versión actual', value: 'v2', mono: true },
    { key: 'Tamaño', value: '2.4 MB', mono: true },
    { key: 'Válido hasta', value: '15/06/2027', vigencia: true },
    { key: 'Fecha subida', value: '15/06/2026' },
  ],
  historialVersiones: [
    {
      version: 'v2',
      estado: 'PENDIENTE',
      fecha: '15/06/2026',
      origenCarga: 'usuario',
      autor: 'María López',
      esActiva: true,
    },
    {
      version: 'v1',
      estado: 'RECHAZADO',
      fecha: '02/06/2026',
      origenCarga: 'usuario',
      autor: 'María López',
      esActiva: false,
      revisor: 'Carlos Mendoza',
      fechaRevision: '05/06/2026',
      motivoVersion: 'La firma del médico no es legible',
    },
  ],
  motivoRechazo: undefined,
  revisorRechazo: undefined,
}

// ── Subcomponentes ──────────────────────────────────────────────────────────────

function EstadoBadge({ estado }: { estado: EstadoDocDetalle }) {
  return (
    <Badge variant="outline" className={cn('text-xs font-semibold', estadoBadgeCls[estado])}>
      {estado}
    </Badge>
  )
}

function VisorContenido({ doc }: { doc: DocumentoDetalle }) {
  if (doc.tipoContenido === 'cargando') {
    return (
      <div className="min-h-[640px] rounded-lg border border-border bg-muted/20 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-1/3 rounded bg-muted" />
          <div className="h-[560px] w-full rounded bg-muted" />
        </div>
      </div>
    )
  }

  if (doc.tipoContenido === 'error') {
    return (
      <div className="flex min-h-[640px] flex-col items-center justify-center gap-4 rounded-lg border border-border bg-muted/10 p-6 text-center">
        <AlertTriangle className="h-14 w-14 text-rose-500" />
        <p className="text-lg font-semibold text-foreground">No se pudo cargar el documento</p>
        <p className="text-sm text-muted-foreground">
          Ha ocurrido un error al recuperar el archivo desde el servidor.
        </p>
        <Button variant="outline">
          <RotateCcw className="mr-2 h-4 w-4" />
          Reintentar
        </Button>
      </div>
    )
  }

  if (doc.tipoContenido === 'no-previsualizable') {
    return (
      <div className="flex min-h-[640px] flex-col items-center justify-center gap-4 rounded-lg border border-border bg-muted/10 p-6 text-center">
        <FileArchive className="h-16 w-16 text-muted-foreground/60" />
        <p className="text-lg font-semibold text-foreground">Formato no previsualizable</p>
        <p className="font-mono text-sm text-muted-foreground">{doc.nombreArchivo}</p>
        <Button className="bg-[#003399] text-white hover:bg-[#002277]">
          <Download className="mr-2 h-4 w-4" />
          Descargar archivo
        </Button>
      </div>
    )
  }

  return (
    <div className="flex min-h-[640px] flex-col overflow-hidden rounded-lg border border-border">
      <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2.5">
        <span className="font-mono text-sm text-muted-foreground">{doc.nombreArchivo}</span>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <Download className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex flex-1 justify-center bg-muted/10 p-8">
        <div className="w-full max-w-2xl space-y-3 rounded bg-white p-8 shadow-sm">
          <div className="h-6 w-2/5 rounded bg-muted" />
          <div className="h-3 w-full rounded bg-muted/70" />
          <div className="h-3 w-11/12 rounded bg-muted/70" />
          <div className="h-3 w-4/5 rounded bg-muted/70" />
          <div className="h-3 w-full rounded bg-muted/70" />
          <div className="mt-6 h-3 w-1/2 rounded bg-muted/70" />
          <div className="h-3 w-11/12 rounded bg-muted/70" />
          <div className="h-3 w-3/4 rounded bg-muted/70" />
          <div className="mt-6 h-32 w-full rounded bg-muted/40" />
        </div>
      </div>
    </div>
  )
}

function InfoRow({
  meta,
  estado,
}: {
  meta: MetadatoPar
  estado: EstadoDocDetalle
}) {
  // El flag `vigencia` evalúa el propio valor del metadato (una fecha) contra HOY_SIMULADO.
  const vigenciaCls = meta.vigencia ? clasificarVigencia(estado, meta.value) : undefined
  const valueCls = cn('text-sm font-medium text-foreground', meta.mono && 'font-mono', vigenciaCls)

  // Sin etiqueta → el valor ocupa toda la fila alineado a la derecha.
  if (meta.key === undefined) {
    return (
      <div className="flex items-center justify-end border-b border-border/50 py-2.5">
        <span className={valueCls}>{meta.value}</span>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/50 py-2.5">
      <span className="text-sm text-muted-foreground">{meta.key}</span>
      <span className={valueCls}>{meta.value}</span>
    </div>
  )
}

// ── Componente ────────────────────────────────────────────────────────────────

export function DocumentoDetailPage({
  doc = DOCUMENTO_MOCK_BASE,
  isAdmin: isAdminProp,
  defaultModal = null,
}: DocumentoDetailPageProps) {
  const navigate = useNavigate()
  useParams<{ id: string }>()
  const isAdmin = useIsAdmin(isAdminProp)

  const [modal, setModal] = useState<'aprobar' | 'rechazar' | null>(defaultModal)
  const [comentarioAprobar, setComentarioAprobar] = useState('')
  const [motivoRechazo, setMotivoRechazo] = useState('')
  const [errorMotivo, setErrorMotivo] = useState(false)

  function cerrarModal() {
    setModal(null)
    setComentarioAprobar('')
    setMotivoRechazo('')
    setErrorMotivo(false)
  }

  function confirmarRechazo() {
    if (motivoRechazo.trim().length === 0) {
      setErrorMotivo(true)
      return
    }
    cerrarModal()
  }

  // Route state para "Cargar nueva versión": contexto COMPLETO derivado del documento
  // actual, de modo que CargarDocumentoPage arranque con proveedor/entidad/tipo fijados.
  const nuevaVersionState: { contexto: ContextoCarga } = {
    contexto: {
      tipoAsunto: MAPA_TIPO_SUJETO_A_ASUNTO[doc.tipoSujeto],
      proveedorId: doc.proveedorId,
      proveedorNombre: doc.contratista,
      entidadId: doc.entidadId,
      entidadNombre: doc.sujetoNombre,
      nivelRiesgo: doc.nivelRiesgo,
      tipoDocumentalSlug: doc.tipoDocumentalSlug,
      tipoDocumentalNombre: doc.tipoDocumento,
    },
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-6">
      <Button
        variant="ghost"
        size="sm"
        className="mb-4 -ml-2 text-muted-foreground"
        onClick={() => navigate(-1)}
      >
        <ArrowLeft className="mr-1.5 h-4 w-4" />
        Volver
      </Button>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[7fr_3fr]">
        {/* Columna izquierda */}
        <div className="flex flex-col">
          {/* Header sticky */}
          <div className="sticky top-0 z-10 border-b border-border bg-white px-6 py-4">
            <div className="flex items-start justify-between gap-4">
              <EstadoBadge estado={doc.estado} />
              <div className="flex items-center gap-2">
                {/* Acción de negocio independiente de aprobar/rechazar: siempre visible.
                    Navega a la carga con contexto COMPLETO; el backend infiere el versionado
                    de la tripleta (tipoAsunto, entidadId, tipoDocumentalSlug). */}
                <Button
                  variant="outline"
                  className="border-border"
                  onClick={() => navigate(PATHS.CARGAR_DOCUMENTO_STANDALONE, { state: nuevaVersionState })}
                >
                  <UploadCloud className="mr-2 h-4 w-4" />
                  Cargar nueva versión
                </Button>
                {isAdmin && doc.tipoRequiereAprobacion === 'S' && doc.estado === 'PENDIENTE' && (
                  <>
                    <Button
                      variant="outline"
                      className="border border-destructive bg-white text-destructive hover:bg-destructive/5"
                      onClick={() => setModal('rechazar')}
                    >
                      Rechazar
                    </Button>
                    <Button
                      className="rounded-lg bg-[#003399] text-white hover:bg-[#002277]"
                      onClick={() => setModal('aprobar')}
                    >
                      Aprobar
                    </Button>
                  </>
                )}
              </div>
            </div>
            <h1 className="mt-3 text-xl font-bold text-foreground">{doc.tipoDocumento}</h1>
            <p className="mt-1 font-mono text-sm text-muted-foreground">{doc.codigo}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Sujeto: {doc.sujetoNombre} ({doc.tipoSujeto})
            </p>
          </div>

          {/* Banner caducado */}
          {doc.estado === 'CADUCADO' && (
            <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-6 py-2 text-rose-700">
              <p className="text-sm font-medium">
                Este documento ha caducado y requiere renovación inmediata
              </p>
            </div>
          )}

          {/* Visor de contenido */}
          <div className="mt-4">
            <VisorContenido doc={doc} />
          </div>
        </div>

        {/* Columna derecha — sidebar */}
        <div className="flex flex-col gap-5">
          {/* Información */}
          <Card className="p-5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Información
            </p>
            <div className="mt-3">
              {/* "Subido por" va separado: tiene lógica especial (badge API vs nombre). */}
              <div className="flex items-center justify-between gap-3 border-b border-border/50 py-2.5">
                <span className="text-sm text-muted-foreground">Subido por</span>
                {doc.origenCarga === 'api' ? (
                  <span className="rounded bg-sky-100 px-2 py-0.5 font-mono text-xs text-sky-700">
                    Subido vía API
                  </span>
                ) : (
                  <span className="text-sm font-medium text-foreground">{doc.subidoPor}</span>
                )}
              </div>
              {doc.metadatos.map((meta, i) => (
                <InfoRow key={meta.key ?? `meta-${i}`} meta={meta} estado={doc.estado} />
              ))}
            </div>
          </Card>

          {/* Historial de versiones */}
          <Card className="p-5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Historial de versiones
            </p>
            <div className="mt-3 space-y-2">
              {doc.historialVersiones.map((v) => (
                <div
                  key={v.version}
                  className={cn(
                    'space-y-1 rounded-md px-3 py-3',
                    v.esActiva && 'border-l-2 border-[#003399] bg-muted/30',
                  )}
                >
                  {/* Línea 1: versión + estado + chip activa */}
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold">{v.version}</span>
                    <EstadoBadge estado={v.estado} />
                    {v.esActiva && (
                      <span className="rounded border border-blue-100 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#003399]">
                        activa
                      </span>
                    )}
                  </div>
                  {/* Línea 2: fecha · origen de carga */}
                  <p className="text-xs text-muted-foreground">
                    {v.fecha} ·{' '}
                    {v.origenCarga === 'api' ? (
                      <span className="font-mono">Subido vía API</span>
                    ) : (
                      `Subido por ${v.autor}`
                    )}
                  </p>
                  {/* Línea 3: revisor + fecha de revisión */}
                  {v.revisor && (
                    <p className="text-xs text-muted-foreground">
                      Revisado por {v.revisor}
                      {v.fechaRevision ? ` · ${v.fechaRevision}` : ''}
                    </p>
                  )}
                  {/* Línea 4: motivo de rechazo de la versión */}
                  {v.motivoVersion && v.estado === 'RECHAZADO' && (
                    <p className="text-xs italic text-foreground">"{v.motivoVersion}"</p>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Modal aprobar */}
      {modal === 'aprobar' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-[480px] rounded-lg border border-border bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-foreground">Confirmar aprobación</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {doc.tipoDocumento} — {doc.sujetoNombre}
            </p>
            <label className="mt-4 block text-sm font-medium text-foreground">
              Comentario (opcional)
            </label>
            <Textarea
              className="mt-1.5"
              rows={3}
              value={comentarioAprobar}
              onChange={(e) => setComentarioAprobar(e.target.value)}
              placeholder="Añade un comentario para el historial..."
            />
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={cerrarModal}>
                Cancelar
              </Button>
              <Button className="bg-[#003399] text-white hover:bg-[#002277]" onClick={cerrarModal}>
                Confirmar aprobación
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal rechazar */}
      {modal === 'rechazar' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-[480px] rounded-lg border border-border bg-white p-6 shadow-xl">
            <h2 className="flex items-center gap-2 text-lg font-bold text-destructive">
              <XCircle className="h-5 w-5" />
              Rechazar documento
            </h2>
            <div className="mt-3 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-amber-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="text-xs">
                El proveedor recibirá una notificación con el motivo y deberá subir una nueva versión.
              </p>
            </div>
            <label className="mt-4 block text-sm font-medium text-foreground">
              Motivo del rechazo *
            </label>
            <Textarea
              className={cn('mt-1.5', errorMotivo && 'border-destructive')}
              rows={3}
              value={motivoRechazo}
              onChange={(e) => {
                setMotivoRechazo(e.target.value)
                if (e.target.value.trim().length > 0) setErrorMotivo(false)
              }}
              placeholder="Describe por qué se rechaza este documento..."
            />
            {errorMotivo && (
              <p className="mt-1 text-xs font-medium text-destructive">El motivo es obligatorio</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGERENCIAS_RECHAZO.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                  onClick={() => {
                    setMotivoRechazo(s)
                    setErrorMotivo(false)
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={cerrarModal}>
                Cancelar
              </Button>
              <Button
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={confirmarRechazo}
              >
                Confirmar rechazo
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
