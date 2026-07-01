import { useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronsUpDown,
  FileCheck,
  Info,
  Plus,
  UploadCloud,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

// ── Tipos ──────────────────────────────────────────────────────────────────────

export type TipoAsunto = 'proveedor' | 'trabajador' | 'maquinaria'
export type NivelRiesgo = 'A' | 'B' | 'C' | 'D'

export interface CampoMetadato {
  code: string
  nombre: string
  tipo: 'STRING' | 'NUMBER' | 'DATE' | 'BOOLEAN'
  requerido: boolean
}

export interface TipoDocumentalCarga {
  id: string
  slug: string
  nombre: string
  tiposAsunto: TipoAsunto[]
  requiereAprobacion: boolean
  validUntilAutoCalculada: boolean
  // campos: modelo fiel a MetadataField del spec (openapi-documents-api.yaml) — sin render hoy,
  // pendiente editor en Tipos de documento (ver GAP-9 en tipos-documento-view-spec.md)
  campos: CampoMetadato[]
}

export interface EntidadCarga {
  id: string
  nombre: string
  tipo: TipoAsunto
  nivelRiesgo?: NivelRiesgo
  nivelRiesgoHeredado?: boolean
  contratoId?: string
  contratoNombre?: string
}

export interface ProveedorCarga {
  id: string
  razonSocial: string
  cif: string
  nivelRiesgo: NivelRiesgo
}

export interface MetadatoLibre {
  _id: string // React key interno, generado con contador a nivel de módulo
  key: string
  value: string
}

export interface ContextoCarga {
  proveedorId?: string
  proveedorNombre?: string
  proveedorNivelRiesgo?: NivelRiesgo // si viene del contexto, no necesito buscarlo en mock
  tipoAsunto?: TipoAsunto
  entidadId?: string
  entidadNombre?: string
  nivelRiesgo?: NivelRiesgo
  nivelRiesgoHeredado?: boolean
  contratoNombre?: string
  tipoDocumentalSlug?: string
  tipoDocumentalNombre?: string
  esObligatorio?: boolean
}

export type EstadoUpload = 'idle' | 'uploading' | 'exito' | 'error'
export type ErrorArchivo = 'tamano' | 'tipo' | null

export interface CargarDocumentoPageProps {
  contexto?: ContextoCarga
  estadoUploadInicial?: EstadoUpload
  errorArchivoInicial?: ErrorArchivo
  archivoSimuladoNombre?: string
  archivoSimuladoTamano?: string
}

// ── Configuración visual ──────────────────────────────────────────────────────

const ASUNTO_LABELS: Record<TipoAsunto, string> = {
  proveedor: 'Proveedor',
  trabajador: 'Trabajador',
  maquinaria: 'Maquinaria',
}

const ASUNTO_BADGE_CLS: Record<TipoAsunto, string> = {
  proveedor: 'bg-[#003399]/10 text-[#003399]',
  trabajador: 'bg-emerald-100 text-emerald-700',
  maquinaria: 'bg-amber-100 text-amber-700',
}

const ENTIDAD_PLACEHOLDER: Record<TipoAsunto, string> = {
  proveedor: 'Selecciona un proveedor',
  trabajador: 'Selecciona un trabajador',
  maquinaria: 'Selecciona una máquina / vehículo',
}

const ENTIDAD_LABEL: Record<TipoAsunto, string> = {
  proveedor: 'Proveedor',
  trabajador: 'Trabajador',
  maquinaria: 'Máquina / Vehículo',
}

// ── Mock data ─────────────────────────────────────────────────────────────────

// TODO: reemplazar con useQuery → GET /suppliers
const PROVEEDORES_MOCK: ProveedorCarga[] = [
  { id: 'p01', razonSocial: 'Iberia Automoción S.L.', cif: 'B12345678', nivelRiesgo: 'A' },
  { id: 'p02', razonSocial: 'Transportes Centrales S.A.', cif: 'A87654321', nivelRiesgo: 'B' },
  { id: 'p03', razonSocial: 'Construcciones Levante S.A.', cif: 'A11111111', nivelRiesgo: 'B' },
  { id: 'p04', razonSocial: 'Logística Norte S.L.', cif: 'B22222222', nivelRiesgo: 'C' },
  { id: 'p05', razonSocial: 'Servicios Industriales Sur S.L.', cif: 'B33333333', nivelRiesgo: 'A' },
  { id: 'p06', razonSocial: 'Grupo Energético Ibérico S.A.', cif: 'A44444444', nivelRiesgo: 'B' },
  { id: 'p07', razonSocial: 'Mantenimiento Global S.L.', cif: 'B55555555', nivelRiesgo: 'C' },
  { id: 'p08', razonSocial: 'Instalaciones Técnicas R.L.', cif: 'B66666666', nivelRiesgo: 'D' },
]

// TODO: reemplazar con useQuery → GET /suppliers/{id}/entities?type=WORKER
const TRABAJADORES_MOCK: EntidadCarga[] = [
  {
    id: 'W-001',
    nombre: 'Juan García Pérez',
    tipo: 'trabajador',
    nivelRiesgo: 'B',
    nivelRiesgoHeredado: true,
    contratoId: 'C-101',
    contratoNombre: 'Contrato Obra Norte 2026',
  },
  {
    id: 'W-002',
    nombre: 'Laura Martínez Ruiz',
    tipo: 'trabajador',
    nivelRiesgo: 'A',
    nivelRiesgoHeredado: true,
    contratoId: 'C-102',
    contratoNombre: 'Contrato Mantenimiento Sur',
  },
  {
    id: 'W-003',
    nombre: 'Pedro Sánchez López',
    tipo: 'trabajador',
    nivelRiesgo: 'C',
    nivelRiesgoHeredado: true,
    contratoId: 'C-101',
    contratoNombre: 'Contrato Obra Norte 2026',
  },
]

// TODO: reemplazar con useQuery → GET /suppliers/{id}/entities?type=MACHINERY
const MAQUINARIA_MOCK: EntidadCarga[] = [
  {
    id: 'M-001',
    nombre: 'Camión Volvo FH · 4872-KLP',
    tipo: 'maquinaria',
    nivelRiesgo: 'B',
    nivelRiesgoHeredado: true,
    contratoId: 'C-101',
    contratoNombre: 'Contrato Obra Norte 2026',
  },
  {
    id: 'M-002',
    nombre: 'Grúa Liebherr LTM · 1120-RTV',
    tipo: 'maquinaria',
    nivelRiesgo: 'A',
    nivelRiesgoHeredado: true,
    contratoId: 'C-102',
    contratoNombre: 'Contrato Mantenimiento Sur',
  },
]

// TODO: reemplazar con useQuery → GET /document-types
export const TIPOS_DOCUMENTALES_MOCK: TipoDocumentalCarga[] = [
  {
    id: 'dt-01',
    slug: 'medical-fitness-certificate',
    nombre: 'Certificado de Aptitud Médica',
    tiposAsunto: ['trabajador'],
    requiereAprobacion: true,
    validUntilAutoCalculada: false,
    campos: [
      { code: 'issuing-entity', nombre: 'Entidad emisora', tipo: 'STRING', requerido: true },
      { code: 'issue-date', nombre: 'Fecha de emisión', tipo: 'DATE', requerido: true },
    ],
  },
  {
    id: 'dt-02',
    slug: 'prl-basic-training',
    nombre: 'Formación PRL Básica (60h)',
    tiposAsunto: ['trabajador'],
    requiereAprobacion: false,
    validUntilAutoCalculada: false,
    campos: [
      { code: 'training-center', nombre: 'Centro de formación', tipo: 'STRING', requerido: true },
      { code: 'hours', nombre: 'Horas completadas', tipo: 'NUMBER', requerido: true },
    ],
  },
  {
    id: 'dt-03',
    slug: 'itv-certificate',
    nombre: 'Certificado ITV',
    tiposAsunto: ['maquinaria'],
    requiereAprobacion: false,
    validUntilAutoCalculada: false,
    campos: [{ code: 'station', nombre: 'Estación ITV', tipo: 'STRING', requerido: false }],
  },
  {
    id: 'dt-04',
    slug: 'liability-insurance',
    nombre: 'Póliza de Responsabilidad Civil',
    tiposAsunto: ['proveedor'],
    requiereAprobacion: true,
    validUntilAutoCalculada: false,
    campos: [
      { code: 'insurer', nombre: 'Aseguradora', tipo: 'STRING', requerido: true },
      { code: 'policy-number', nombre: 'Número de póliza', tipo: 'STRING', requerido: true },
    ],
  },
  {
    id: 'dt-05',
    slug: 'prevention-plan',
    nombre: 'Plan de Prevención de Contrato',
    tiposAsunto: ['proveedor'],
    requiereAprobacion: true,
    validUntilAutoCalculada: true,
    campos: [{ code: 'coordinator', nombre: 'Coordinador de seguridad', tipo: 'STRING', requerido: true }],
  },
  {
    id: 'dt-06',
    slug: 'conformity-certificate',
    nombre: 'Declaración de Conformidad CE',
    tiposAsunto: ['maquinaria'],
    requiereAprobacion: false,
    validUntilAutoCalculada: false,
    campos: [],
  },
]

// Contador a nivel de módulo para IDs de tags — evita colisiones de React key
let _metadatoCounter = 0
function newMetadatoId() {
  return String(++_metadatoCounter)
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function entidadesParaTipo(tipo: TipoAsunto): EntidadCarga[] {
  if (tipo === 'trabajador') return TRABAJADORES_MOCK
  if (tipo === 'maquinaria') return MAQUINARIA_MOCK
  return [] // proveedor: la entidad ya está seleccionada (el proveedor mismo)
}

function validarArchivo(file: File): ErrorArchivo {
  const MB = 1024 * 1024
  if (file.size > 25 * MB) return 'tamano'
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) return 'tipo'
  return null
}

function formatearTamano(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// ── Subcomponentes ────────────────────────────────────────────────────────────

interface ComboboxOption {
  id: string
  label: string
  sublabel?: string
}

function SearchableCombobox({
  options,
  value,
  onSelect,
  placeholder,
  searchPlaceholder,
  disabled,
}: {
  options: ComboboxOption[]
  value: string | null
  onSelect: (id: string) => void
  placeholder: string
  searchPlaceholder?: string
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const selected = options.find((o) => o.id === value) ?? null

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="w-full justify-between font-normal"
        >
          {selected ? (
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="truncate">{selected.label}</span>
              {selected.sublabel && (
                <span className="shrink-0 text-xs text-muted-foreground">{selected.sublabel}</span>
              )}
            </span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0"
        align="start"
        style={{ width: 'var(--radix-popover-trigger-width)' }}
      >
        <Command
          filter={(itemValue, search) => {
            const opt = options.find((o) => o.id === itemValue)
            if (!opt) return 0
            const haystack = `${opt.label} ${opt.sublabel ?? ''}`.toLowerCase()
            return haystack.includes(search.toLowerCase()) ? 1 : 0
          }}
        >
          <CommandInput placeholder={searchPlaceholder ?? 'Buscar…'} />
          <CommandList>
            <CommandEmpty>Sin resultados.</CommandEmpty>
            <CommandGroup>
              {options.map((opt) => (
                <CommandItem
                  key={opt.id}
                  value={opt.id}
                  onSelect={(id) => {
                    onSelect(id)
                    setOpen(false)
                  }}
                >
                  <Check
                    className={cn('mr-2 h-4 w-4', value === opt.id ? 'opacity-100' : 'opacity-0')}
                  />
                  <span className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
                    <span className="truncate">{opt.label}</span>
                    {opt.sublabel && (
                      <span className="shrink-0 text-xs text-muted-foreground">{opt.sublabel}</span>
                    )}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

function TagsEditor({
  tags,
  onChange,
}: {
  tags: MetadatoLibre[]
  onChange: (tags: MetadatoLibre[]) => void
}) {
  const [keyInput, setKeyInput] = useState('')
  const [valueInput, setValueInput] = useState('')

  const puedeAnadir = keyInput.trim().length > 0 && valueInput.trim().length > 0

  function anadir() {
    if (!puedeAnadir) return
    onChange([...tags, { _id: newMetadatoId(), key: keyInput.trim(), value: valueInput.trim() }])
    setKeyInput('')
    setValueInput('')
  }

  function eliminar(id: string) {
    onChange(tags.filter((t) => t._id !== id))
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      anadir()
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Label className="mb-1.5 block text-xs text-muted-foreground">Clave</Label>
          <Input
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ej. Nº de expediente"
          />
        </div>
        <div className="flex-1">
          <Label className="mb-1.5 block text-xs text-muted-foreground">Valor</Label>
          <Input
            value={valueInput}
            onChange={(e) => setValueInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ej. EXP-2026-0042"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={!puedeAnadir}
          onClick={anadir}
          aria-label="Añadir metadato"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag._id}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 py-1 pl-3 pr-1.5 text-xs text-foreground"
            >
              <span className="font-medium">{tag.key}</span>
              <span className="text-muted-foreground">·</span>
              <span>{tag.value}</span>
              <button
                type="button"
                onClick={() => eliminar(tag._id)}
                aria-label={`Eliminar ${tag.key}`}
                className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

function NivelRiesgoBadge({
  nivel,
  heredado,
  contratoNombre,
}: {
  nivel: NivelRiesgo
  heredado?: boolean
  contratoNombre?: string
}) {
  return (
    <div className="space-y-0.5 text-right">
      <span className="inline-flex items-center rounded px-2 py-0.5 text-xs font-bold bg-[#1a1a2e] text-white">
        NIVEL {nivel}
      </span>
      {heredado && contratoNombre && (
        <p className="text-xs text-muted-foreground">Heredado de: {contratoNombre}</p>
      )}
    </div>
  )
}

function DirectricesCard() {
  return (
    <Card className="border-amber-200 bg-amber-50 p-4">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-amber-800">
        ① Directrices de cumplimiento
      </p>
      <ul className="mt-2 space-y-1.5">
        {[
          'Asegúrese de que el documento sea legible y esté vigente.',
          'Tamaño máximo por archivo: 25 MB.',
          'Formatos aceptados: PDF, JPG, PNG.',
        ].map((text) => (
          <li key={text} className="flex items-start gap-2 text-xs text-amber-700">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            {text}
          </li>
        ))}
      </ul>
    </Card>
  )
}

// ── Componente principal ──────────────────────────────────────────────────────

export function CargarDocumentoPage({
  contexto: contextoProp,
  estadoUploadInicial = 'idle',
  errorArchivoInicial = null,
  archivoSimuladoNombre,
  archivoSimuladoTamano,
}: CargarDocumentoPageProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const params = useParams()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Fuente del contexto de carga, por orden de prioridad:
  //   1. prop `contexto` (Storybook / uso directo del componente).
  //   2. route state inyectado por React Router al navegar
  //      (navigate(path, { state: { contexto } })) — contexto estructurado.
  //   3. sin state → arranca vacío (Caso A: carga standalone).
  // Además, en la ruta anidada /proveedores/:id/documentos/nuevo, useParams().id
  // cubre proveedorId cuando el state no lo trae.
  const contextoState = (location.state as { contexto?: ContextoCarga } | null)?.contexto
  const contextoBase = contextoProp ?? contextoState
  const contexto: ContextoCarga | undefined =
    contextoBase || params.id
      ? { ...contextoBase, proveedorId: contextoBase?.proveedorId ?? params.id }
      : undefined

  const [proveedorId, setProveedorId] = useState<string | null>(contexto?.proveedorId ?? null)
  const [tipoAsunto, setTipoAsunto] = useState<TipoAsunto | null>(contexto?.tipoAsunto ?? null)
  const [entidadId, setEntidadId] = useState<string | null>(contexto?.entidadId ?? null)
  const [tipoDocumentalId, setTipoDocumentalId] = useState<string | null>(
    contexto?.tipoDocumentalSlug
      ? (TIPOS_DOCUMENTALES_MOCK.find((t) => t.slug === contexto.tipoDocumentalSlug)?.id ?? null)
      : null,
  )
  const [metadatosLibres, setMetadatosLibres] = useState<MetadatoLibre[]>([])
  const [archivo, setArchivo] = useState<File | null>(null)
  const [errorArchivo, setErrorArchivo] = useState<ErrorArchivo>(errorArchivoInicial)
  const [validoDesde, setValidoDesde] = useState('')
  const [validoHasta, setValidoHasta] = useState('')
  const [estadoUpload, setEstadoUpload] = useState<EstadoUpload>(estadoUploadInicial)
  const [dragOver, setDragOver] = useState(false)
  const [errorSinArchivo, setErrorSinArchivo] = useState(false)

  const tipoDocumentalSeleccionado =
    TIPOS_DOCUMENTALES_MOCK.find((t) => t.id === tipoDocumentalId) ?? null

  const tiposDisponibles = TIPOS_DOCUMENTALES_MOCK.filter((t) =>
    tipoAsunto ? t.tiposAsunto.includes(tipoAsunto) : true,
  )

  const entidadDinamica: EntidadCarga | null = tipoAsunto
    ? (entidadesParaTipo(tipoAsunto).find((e) => e.id === entidadId) ?? null)
    : null

  // Proveedor pre-cargado desde contexto no está en el mock local; caemos al nombre del contexto.
  const proveedorSeleccionado: { razonSocial: string; nivelRiesgo?: NivelRiesgo } | null =
    (proveedorId ? PROVEEDORES_MOCK.find((p) => p.id === proveedorId) : null) ??
    (contexto?.proveedorNombre
      ? { razonSocial: contexto.proveedorNombre, nivelRiesgo: contexto.proveedorNivelRiesgo }
      : null)

  const nivelRiesgoActivo = entidadDinamica?.nivelRiesgo ?? contexto?.nivelRiesgo ?? null
  const nivelHeredado = entidadDinamica?.nivelRiesgoHeredado ?? contexto?.nivelRiesgoHeredado ?? false
  const contratoNombreActivo = entidadDinamica?.contratoNombre ?? contexto?.contratoNombre

  const archivoEfectivo: { name: string } | null =
    archivo ?? (archivoSimuladoNombre ? { name: archivoSimuladoNombre } : null)

  const puedeSubir =
    proveedorId !== null &&
    tipoAsunto !== null &&
    tipoDocumentalId !== null &&
    archivoEfectivo !== null &&
    estadoUpload !== 'uploading'

  const proveedorFijo = Boolean(contexto?.proveedorId)
  const tipoAsuntoFijo = Boolean(contexto?.tipoAsunto)
  const entidadFija = Boolean(contexto?.entidadId)
  const hayContexto = Boolean(
    proveedorId || tipoAsunto || entidadDinamica?.nombre || nivelRiesgoActivo,
  )

  const proveedorOptions: ComboboxOption[] = PROVEEDORES_MOCK.map((p) => ({
    id: p.id,
    label: p.razonSocial,
    sublabel: p.cif,
  }))

  const entidadOptions: ComboboxOption[] = tipoAsunto
    ? entidadesParaTipo(tipoAsunto).map((e) => ({
        id: e.id,
        label: e.nombre,
        sublabel: e.nivelRiesgo ? `N${e.nivelRiesgo} · ${e.contratoNombre ?? ''}` : undefined,
      }))
    : []

  function handleProveedorChange(id: string) {
    if (proveedorFijo) return
    setProveedorId(id)
  }

  function handleTipoAsuntoChange(tipo: TipoAsunto) {
    if (tipoAsuntoFijo) return
    setTipoAsunto(tipo)
    setEntidadId(null)
    setTipoDocumentalId(null)
  }

  function handleEntidadChange(id: string) {
    setEntidadId(id)
  }

  function handleTipoDocumentalChange(id: string) {
    setTipoDocumentalId(id)
  }

  function procesarArchivo(file: File) {
    const err = validarArchivo(file)
    if (err) {
      setErrorArchivo(err)
      setArchivo(null)
    } else {
      setErrorArchivo(null)
      setArchivo(file)
      setErrorSinArchivo(false)
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) procesarArchivo(file)
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) procesarArchivo(file)
  }

  function handleSubmit() {
    if (!archivoEfectivo) {
      setErrorSinArchivo(true)
      return
    }
    setEstadoUpload('uploading')
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      {/* Breadcrumb */}
      <div className="mb-4 flex items-center gap-1.5 text-sm text-muted-foreground">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {contexto?.proveedorNombre ?? 'Documentación'}
        </button>
        <span>/</span>
        <span className="font-medium text-foreground">Cargar documento</span>
      </div>

      <h1 className="text-2xl font-bold text-foreground">Cargar documento</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Sube un nuevo documento para que el equipo PRL lo valide.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[5fr_7fr]">
        {/* ── Columna izquierda — upload + contexto + directrices ── */}
        <div className="order-2 flex flex-col gap-4 lg:order-1 lg:sticky lg:top-6 lg:self-start">
          {/* Drop zone */}
          <div
            role="region"
            aria-label="Zona de subida de archivo"
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={cn(
              'flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-6 text-center transition-colors',
              dragOver && 'border-[#003399]/60 bg-[#003399]/5',
              archivoEfectivo && !errorArchivo && !dragOver && 'border-[#003399]/40 bg-[#003399]/5',
              errorSinArchivo && !archivoEfectivo && 'border-destructive',
              !dragOver && !archivoEfectivo && !errorSinArchivo && 'border-border bg-muted/20',
            )}
          >
            {archivoEfectivo && !errorArchivo ? (
              <>
                <FileCheck className="h-10 w-10 text-emerald-500" />
                <div>
                  <p className="font-mono text-sm font-medium text-foreground">
                    {archivoEfectivo.name}
                  </p>
                  {archivo && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatearTamano(archivo.size)}
                    </p>
                  )}
                  {!archivo && archivoSimuladoTamano && (
                    <p className="mt-0.5 text-xs text-muted-foreground">{archivoSimuladoTamano}</p>
                  )}
                </div>
                <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                  Cambiar archivo
                </Button>
              </>
            ) : (
              <>
                <UploadCloud className="h-12 w-12 text-[#003399]/60" />
                <div>
                  <p className="font-semibold text-foreground">Arrastra el archivo aquí</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">PDF, JPG o PNG · Máx. 25 MB</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                  Seleccionar archivo
                </Button>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={handleFileInput}
            />
          </div>

          {/* Error de archivo */}
          {errorArchivo && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {errorArchivo === 'tamano'
                ? 'El archivo supera el límite de 25 MB.'
                : 'Formato no permitido. Usa PDF, JPG o PNG.'}
            </div>
          )}
          {errorSinArchivo && !archivoEfectivo && (
            <p className="text-sm text-destructive">Selecciona un archivo para continuar.</p>
          )}

          {/* Card de contexto dinámico */}
          {hayContexto && (
            <Card className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Contexto de carga
              </p>
              <div className="mt-3 space-y-2.5">
                {proveedorSeleccionado && (
                  <div className="flex items-start justify-between gap-2">
                    <span className="shrink-0 text-xs text-muted-foreground">Proveedor</span>
                    <span className="flex items-center gap-1.5 text-right text-xs font-medium text-foreground">
                      {proveedorSeleccionado.razonSocial}
                      {proveedorSeleccionado.nivelRiesgo && (
                        <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold bg-[#1a1a2e] text-white">
                          N{proveedorSeleccionado.nivelRiesgo}
                        </span>
                      )}
                    </span>
                  </div>
                )}
                {tipoAsunto && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">Asunto</span>
                    <span
                      className={cn(
                        'rounded px-2 py-0.5 text-xs font-semibold',
                        ASUNTO_BADGE_CLS[tipoAsunto],
                      )}
                    >
                      {ASUNTO_LABELS[tipoAsunto]}
                    </span>
                  </div>
                )}
                {tipoAsunto !== 'proveedor' && (entidadDinamica?.nombre ?? contexto?.entidadNombre) && (
                  <div className="flex items-start justify-between gap-2">
                    <span className="shrink-0 text-xs text-muted-foreground">Entidad</span>
                    <span className="max-w-[60%] text-right text-xs font-medium text-foreground">
                      {entidadDinamica?.nombre ?? contexto?.entidadNombre}
                    </span>
                  </div>
                )}
                {tipoAsunto !== 'proveedor' && nivelRiesgoActivo && (
                  <div className="flex items-start justify-between gap-2">
                    <span className="shrink-0 text-xs text-muted-foreground">Riesgo entidad</span>
                    <NivelRiesgoBadge
                      nivel={nivelRiesgoActivo}
                      heredado={nivelHeredado}
                      contratoNombre={contratoNombreActivo}
                    />
                  </div>
                )}
                {contexto?.esObligatorio && (
                  <div className="flex items-center justify-end">
                    <span className="rounded-full border border-rose-200 bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">
                      OBLIGATORIO
                    </span>
                  </div>
                )}
                {metadatosLibres.length > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">Metadatos</span>
                    <span className="text-right text-xs font-medium text-foreground">
                      {metadatosLibres.length} añadido{metadatosLibres.length === 1 ? '' : 's'}
                    </span>
                  </div>
                )}
              </div>
            </Card>
          )}

          <DirectricesCard />
        </div>

        {/* ── Columna derecha — formulario ── */}
        <div className="order-1 flex flex-col gap-6 lg:order-2">
          {/* Sección: Proveedor (siempre el primer campo) */}
          <section>
            <Label className="mb-1.5 block text-sm font-semibold text-foreground">
              Proveedor <span className="text-destructive">*</span>
            </Label>
            <SearchableCombobox
              options={proveedorOptions}
              value={proveedorId}
              onSelect={handleProveedorChange}
              placeholder="Selecciona un proveedor"
              searchPlaceholder="Buscar por nombre o CIF…"
              disabled={proveedorFijo}
            />
          </section>

          {/* Sección: Tipo de asunto */}
          {proveedorId !== null && (
            <section>
              <Label className="mb-3 block text-sm font-semibold text-foreground">
                Tipo de asunto <span className="text-destructive">*</span>
              </Label>
              <div
                className={cn(
                  'flex flex-wrap gap-2',
                  tipoAsuntoFijo && 'pointer-events-none opacity-60',
                )}
              >
                {(['proveedor', 'trabajador', 'maquinaria'] as TipoAsunto[]).map(
                  (tipo) => (
                    <button
                      key={tipo}
                      type="button"
                      onClick={() => handleTipoAsuntoChange(tipo)}
                      className={cn(
                        'rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                        tipoAsunto === tipo
                          ? 'border-[#003399] bg-[#003399] text-white'
                          : 'border-border bg-background text-foreground hover:bg-muted',
                      )}
                    >
                      {ASUNTO_LABELS[tipo]}
                    </button>
                  ),
                )}
              </div>
            </section>
          )}

          {/* Sección: Entidad */}
          {tipoAsunto !== null && tipoAsunto !== 'proveedor' && !entidadFija && (
            <section>
              <Label className="mb-1.5 block text-sm font-semibold text-foreground">
                {ENTIDAD_LABEL[tipoAsunto]} <span className="text-destructive">*</span>
              </Label>
              <SearchableCombobox
                options={entidadOptions}
                value={entidadId}
                onSelect={handleEntidadChange}
                placeholder={ENTIDAD_PLACEHOLDER[tipoAsunto]}
                searchPlaceholder="Buscar…"
              />
            </section>
          )}

          {/* Sección: Tipo de documento */}
          {tipoAsunto !== null && (
            <section>
              <Label className="mb-1.5 block text-sm font-semibold text-foreground">
                Tipo de documento <span className="text-destructive">*</span>
              </Label>
              <Select value={tipoDocumentalId ?? ''} onValueChange={handleTipoDocumentalChange}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona el tipo de documento" />
                </SelectTrigger>
                <SelectContent>
                  {tiposDisponibles.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {tipoDocumentalSeleccionado?.requiereAprobacion && (
                <div className="mt-2 flex items-center gap-1.5 text-xs text-[#003399]">
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  Requiere aprobación del equipo PRL
                </div>
              )}
              {tipoDocumentalSeleccionado?.validUntilAutoCalculada && (
                <p className="mt-1 text-xs text-muted-foreground">
                  La fecha de caducidad se calculará automáticamente.
                </p>
              )}
            </section>
          )}

          {/* Sección: Metadatos adicionales libres */}
          {tipoAsunto !== null && (
            <section>
              <p className="text-sm font-semibold text-foreground">Metadatos adicionales</p>
              <p className="mb-3 text-xs text-muted-foreground">
                Información personalizada como pares clave-valor
              </p>
              <TagsEditor tags={metadatosLibres} onChange={setMetadatosLibres} />
            </section>
          )}

          {/* Sección: Fechas de vigencia */}
          {tipoDocumentalSeleccionado !== null && (
            <section>
              <p className="mb-3 text-sm font-semibold text-foreground">Fechas de vigencia</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label className="mb-1.5 block text-sm text-foreground">Válido desde</Label>
                  <Input
                    type="date"
                    value={validoDesde}
                    onChange={(e) => setValidoDesde(e.target.value)}
                  />
                </div>
                <div>
                  <Label className="mb-1.5 block text-sm text-foreground">
                    Válido hasta{' '}
                    <span className="text-xs font-normal text-muted-foreground">(caducidad)</span>
                  </Label>
                  {tipoDocumentalSeleccionado?.validUntilAutoCalculada ? (
                    <p className="mt-2 text-sm text-muted-foreground">Se calculará automáticamente</p>
                  ) : (
                    <Input
                      type="date"
                      value={validoHasta}
                      onChange={(e) => setValidoHasta(e.target.value)}
                    />
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Footer */}
          <div className="border-t border-border pt-4">
            <div className="flex items-center justify-end gap-3">
              <Button variant="ghost" onClick={() => navigate(-1)}>
                Cancelar
              </Button>
              <Button
                disabled={!puedeSubir}
                className="bg-[#003399] text-white hover:bg-[#002277] disabled:opacity-50"
                onClick={handleSubmit}
              >
                {estadoUpload === 'uploading' ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Subiendo…
                  </span>
                ) : (
                  <>
                    <UploadCloud className="mr-2 h-4 w-4" />
                    Subir documento
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
