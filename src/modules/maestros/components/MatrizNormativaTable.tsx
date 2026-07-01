import { useState } from 'react'
import { toast } from 'sonner'
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  GripVertical,
  Lock,
  Plus,
  Save,
  Settings,
  Trash2,
} from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

// ── Modelo de dominio ──────────────────────────────────────────────────────
// El requisito de una dimensión puede ser obligatorio, opcional, no aplica o
// estar sin configurar (null → celda vacía en la matriz).
export type RequisitoValor = 'OB' | 'OP' | 'NA' | null
export type SiNo = 'S' | 'N'

// Una dimensión es una columna dinámica de la matriz (tipo de entidad sobre la
// que recae el requisito). PROVEEDORES es la dimensión base y va protegida:
// nunca se puede eliminar de la matriz.
export interface Dimension {
  id: string
  label: string
  protected: boolean // true → sin botón eliminar (solo 'proveedores')
}

export interface DocumentoNormativo {
  n: number
  nombre: string
  codigo: string
  dominio: string
  // Mapa dinámico clave = Dimension.id → requisito. Permite añadir/eliminar
  // columnas sin tocar el tipo; una dimensión sin entrada en el mapa se
  // renderiza como celda vacía (igual que null).
  dimensiones: Record<string, RequisitoValor>
  bloqueaInicio: SiNo
  aprobacion: SiNo
  ocrOpt: SiNo
  renovacionDias: number
}

interface MatrizNormativaTableProps {
  documentos: DocumentoNormativo[]
  dimensiones: Dimension[]
  nivelRiesgo: string
  totalDocumentos: number
  paginaActual: number
  totalPaginas: number
  filasPorPagina: number
  onPaginaChange?: (pagina: number) => void
  onFilasPorPaginaChange?: (filas: number) => void
  // Notifica a la página cuando cambia la lista de dimensiones (alta/baja desde
  // el diálogo de gestión interno). La página puede sincronizar su estado para
  // KPIs o el BFF futuro.
  onDimensionesChange?: (dimensiones: Dimension[]) => void
  onGuardarMatriz?: (
    requisitos: Record<number, Record<string, RequisitoValor>>,
    dimensiones: Dimension[],
    context: { nivelRiesgo: string; escenario: string },
  ) => void
  escenario?: string
  escenarioLabel?: string
  readOnly?: boolean
  className?: string
}

// Columnas fijas que no son dimensiones dinámicas: Nº, Maestra.
// 2 fijas; el colSpan del estado vacío suma las dimensiones dinámicas.
const COLUMNAS_FIJAS = 2

// Orden de ciclo al hacer clic en una celda de requisito (modo administrador):
// vacío → OB → OP → NA → vacío. El índice avanza módulo longitud.
const CICLO: RequisitoValor[] = [null, 'OB', 'OP', 'NA']

// ── Celdas de la matriz ──────────────────────────────────────────────────────

/** Cabecera de columna con texto vertical (rotado 180º para leerse de abajo a arriba). */
function VerticalHeader({ label }: { label: string }) {
  return (
    <TableHead className="w-20 align-bottom pb-2">
      <div className="flex h-28 items-end justify-center">
        <span
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground"
        >
          {label}
        </span>
      </div>
    </TableHead>
  )
}

/** Celda de requisito de dimensión: OB / OP / NA / vacío.
 *  Usa <span> en lugar de Badge para evitar hover:bg-primary/80 del cva de shadcn. */
function RequisitoCell({ valor }: { valor: RequisitoValor }) {
  if (valor === 'OB') {
    return (
      <span
        className="inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold"
        style={{ backgroundColor: '#dcfce7', borderColor: '#bbf7d0', color: '#166534' }}
      >
        OB
      </span>
    )
  }
  if (valor === 'OP') {
    return (
      <span
        className="inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold"
        style={{ backgroundColor: '#fef9c3', borderColor: '#fde68a', color: '#92400e' }}
      >
        OP
      </span>
    )
  }
  if (valor === 'NA') {
    return <span className="text-xs text-muted-foreground">NA</span>
  }
  return null
}

export function MatrizNormativaTable({
  documentos,
  dimensiones,
  nivelRiesgo,
  totalDocumentos,
  paginaActual,
  totalPaginas,
  filasPorPagina,
  onPaginaChange,
  onFilasPorPaginaChange,
  onDimensionesChange,
  onGuardarMatriz,
  escenario = 'none',
  escenarioLabel,
  readOnly = false,
  className,
}: MatrizNormativaTableProps) {
  // Gestión de dimensiones interna al componente: el diálogo y la lista de
  // columnas dinámicas viven aquí. La página solo recibe la notificación de
  // cambio vía onDimensionesChange para sincronizar KPIs / BFF futuro.
  const [gestionAbierta, setGestionAbierta] = useState(false)
  const [nuevaDimensionLabel, setNuevaDimensionLabel] = useState('')
  const [dimensionesLocales, setDimensionesLocales] = useState<Dimension[]>(dimensiones)
  // Confirmación de borrado de dimensión: si la dimensión tiene asignaciones
  // activas, abrimos un AlertDialog antes de eliminar para evitar pérdida de
  // configuración accidental. null → diálogo cerrado.
  const [confirmDeleteDim, setConfirmDeleteDim] = useState<{
    id: string
    label: string
    count: number
  } | null>(null)
  const [hasPendingChanges, setHasPendingChanges] = useState(false)

  const handleAddDimension = () => {
    const label = nuevaDimensionLabel.trim()
    if (!label) return
    // El id se deriva del label (slug en minúsculas). Si ya existe, no duplicamos.
    const id = label.toLowerCase().replace(/\s+/g, '_')
    if (dimensionesLocales.some((d) => d.id === id)) return
    const nuevas = [...dimensionesLocales, { id, label, protected: false }]
    setDimensionesLocales(nuevas)
    onDimensionesChange?.(nuevas)
    setNuevaDimensionLabel('')
    setHasPendingChanges(true)
  }

  const handleRemoveDimension = (id: string) => {
    const dim = dimensionesLocales.find((d) => d.id === id)
    if (!dim) return

    // Contar documentos con asignación activa para esta dimensión. Se prioriza
    // el estado editado en memoria (`requisitos`) sobre el valor original del
    // documento; null cuenta como "sin asignación".
    const conAsignacion = documentos.filter(
      (doc) => (requisitos[doc.n]?.[id] ?? doc.dimensiones[id] ?? null) !== null,
    ).length

    if (conAsignacion > 0) {
      setConfirmDeleteDim({ id, label: dim.label, count: conAsignacion })
    } else {
      eliminarDimension(id)
    }
  }

  const eliminarDimension = (id: string) => {
    const nuevas = dimensionesLocales.filter((d) => d.id !== id)
    setDimensionesLocales(nuevas)
    onDimensionesChange?.(nuevas)
    setHasPendingChanges(true)
  }

  // Requisitos de dimensión editables en memoria (modo administrador). Mismo
  // patrón que `renovaciones`: estado UI local clonado de las props; el guardado
  // real irá contra el BFF. La clave externa es Documento.n y la interna es
  // Dimension.id, igual que el mapa `dimensiones` del documento.
  const [requisitos, setRequisitos] = useState<
    Record<number, Record<string, RequisitoValor>>
  >(() => Object.fromEntries(documentos.map((d) => [d.n, { ...d.dimensiones }])))

  const handleRequisitoClick = (docN: number, dimId: string) => {
    setRequisitos((prev) => {
      const actual = prev[docN]?.[dimId] ?? null
      const idx = CICLO.indexOf(actual)
      const siguiente = CICLO[(idx + 1) % CICLO.length]
      return {
        ...prev,
        [docN]: { ...prev[docN], [dimId]: siguiente },
      }
    })
    setHasPendingChanges(true)
  }

  const handleGuardarMatriz = () => {
    onGuardarMatriz?.(requisitos, dimensionesLocales, { nivelRiesgo, escenario })
    setHasPendingChanges(false)
    toast.success('Configuración guardada', {
      description: 'La matriz normativa ha sido actualizada.',
    })
  }

  // Rango "Mostrando X-Y" derivado de la página y el tamaño server-side.
  const desde = totalDocumentos === 0 ? 0 : (paginaActual - 1) * filasPorPagina + 1
  const hasta = Math.min(paginaActual * filasPorPagina, totalDocumentos)

  return (
    <Card className={cn('overflow-hidden', className)}>
      {/* Header del card: contexto de la tabla + botón de gestión */}
      <div className="flex items-center justify-between border-b px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">Maestra de documentos</span>
          <Badge className="border-transparent bg-blue-100 text-xs font-semibold text-blue-800">
            Riesgo {nivelRiesgo}
          </Badge>
          {escenarioLabel && (
            <Badge className="border-transparent bg-purple-100 text-xs font-semibold text-purple-800">
              {escenarioLabel}
            </Badge>
          )}
        </div>
        {readOnly ? (
          <span className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            Solo lectura
          </span>
        ) : (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => setGestionAbierta(true)}
            >
              <Settings className="h-3.5 w-3.5" />
              Gestionar dimensiones
            </Button>
            <Button
              size="sm"
              className="gap-1.5 text-xs"
              disabled={!hasPendingChanges}
              onClick={handleGuardarMatriz}
            >
              <Save className="h-3.5 w-3.5" />
              Guardar configuración
            </Button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent!">
              <TableHead className="w-10 pl-5 align-bottom pb-2 text-xs">Nº</TableHead>
              <TableHead className="align-bottom pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Maestra de documentos
                  </span>
                  <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </TableHead>
              {/* Columnas de dimensión dinámicas */}
              {dimensionesLocales.map((dim) => (
                <VerticalHeader key={dim.id} label={dim.label} />
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {documentos.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={COLUMNAS_FIJAS + dimensionesLocales.length}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No hay documentos configurados.
                </TableCell>
              </TableRow>
            ) : (
              documentos.map((doc) => (
                <TableRow key={doc.n} className="hover:bg-transparent!">
                  <TableCell className="pl-5 tabular-nums text-muted-foreground">
                    {doc.n}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium leading-snug">{doc.nombre}</p>
                    <p className="text-xs text-muted-foreground">
                      {doc.codigo} · {doc.dominio}
                    </p>
                  </TableCell>
                  {/* Celdas de dimensión dinámicas — clic cicla el requisito */}
                  {dimensionesLocales.map((dim) => (
                    <TableCell
                      key={dim.id}
                      className={cn(
                        'text-center',
                        !readOnly && 'cursor-pointer transition-colors hover:bg-muted/30',
                      )}
                      onClick={readOnly ? undefined : () => handleRequisitoClick(doc.n, dim.id)}
                      title={readOnly ? undefined : 'Clic para cambiar: OB → OP → NA → vacío'}
                    >
                      <RequisitoCell valor={requisitos[doc.n]?.[dim.id] ?? null} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* ── Footer: contador, leyenda y paginación ─────────────────────── */}
      <div className="flex flex-col gap-4 border-t px-5 py-3 xl:flex-row xl:items-center xl:justify-between">
        {/* Izquierda: contador + filas por página */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">
            Mostrando {desde}-{hasta} de {totalDocumentos} documentos
          </span>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Filas por página:</span>
            <Select
              value={String(filasPorPagina)}
              onValueChange={(v) => onFilasPorPaginaChange?.(Number(v))}
            >
              <SelectTrigger className="h-8 w-20 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="15">15</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Centro: leyenda de requisitos */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border border-green-200 bg-green-100" />
            Obligatorio (OB)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border border-amber-200 bg-amber-100" />
            Opcional (OP)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-muted" />
            No Aplica (NA)
          </span>
          <span className="italic">
            * Requisitos dinámicos según Nivel de Riesgo configurado
          </span>
        </div>

        {/* Derecha: paginación simple */}
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={paginaActual <= 1}
            onClick={() => onPaginaChange?.(Math.max(1, paginaActual - 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 border-foreground/30 font-bold"
          >
            {paginaActual}
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={paginaActual >= totalPaginas}
            onClick={() => onPaginaChange?.(paginaActual + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* ── Diálogo de gestión de dimensiones ────────────────────────────── */}
      <Dialog open={gestionAbierta} onOpenChange={setGestionAbierta}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Gestionar dimensiones</DialogTitle>
            <DialogDescription>
              Configura las dimensiones de entidad de la matriz. La dimensión
              Proveedores es obligatoria y no puede eliminarse.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            {dimensionesLocales.map((dim) => (
              <div
                key={dim.id}
                className="flex items-center justify-between rounded-md border px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  {dim.protected ? (
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                  ) : (
                    <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                  <span className="text-sm font-medium">{dim.label}</span>
                  {dim.protected && (
                    <Badge variant="outline" className="text-xs text-muted-foreground">
                      Base
                    </Badge>
                  )}
                </div>
                {!dim.protected && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => handleRemoveDimension(dim.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          <div className="flex gap-2 border-t pt-4">
            <Input
              placeholder="Nueva dimensión (ej. Contrato…)"
              value={nuevaDimensionLabel}
              onChange={(e) => setNuevaDimensionLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddDimension()
              }}
              className="text-sm"
            />
            <Button
              onClick={handleAddDimension}
              disabled={!nuevaDimensionLabel.trim()}
              size="sm"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Confirmación de borrado de dimensión con asignaciones ─────────── */}
      <AlertDialog
        open={confirmDeleteDim !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteDim(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Eliminar dimensión "{confirmDeleteDim?.label}"?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDeleteDim?.count === 1
                ? `1 documento tiene requisitos configurados para esta dimensión.`
                : `${confirmDeleteDim?.count} documentos tienen requisitos configurados para esta dimensión.`}
              {' '}Al eliminarla perderás esa configuración. Esta acción no se
              puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmDeleteDim(null)}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (confirmDeleteDim) {
                  eliminarDimension(confirmDeleteDim.id)
                  setConfirmDeleteDim(null)
                }
              }}
            >
              Eliminar dimensión
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
