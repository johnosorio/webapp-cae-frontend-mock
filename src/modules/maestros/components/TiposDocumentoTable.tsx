import { useState } from 'react'
import { toast } from 'sonner'
import { ChevronLeft, ChevronRight, Pencil, Plus, Power, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { cn } from '@/lib/utils'
// El tipo SiNo es compartido con la matriz normativa: un tipo documental define
// los mismos atributos booleanos (bloquea inicio, aprobación, OCR) que luego se
// heredan al asignarlo a una matriz.
import type { SiNo } from './MatrizNormativaTable'

// ── Dominios CAE (lista cerrada) ───────────────────────────────────────────
// Clasificación funcional de documentos CAE. Lista cerrada para garantizar
// consistencia entre tipos documentales; "Otros" cubre casos no catalogados.
export const DOMINIOS_CAE = [
  'Prevención de Riesgos',
  'Formación y Competencias',
  'Salud Laboral',
  'Seguros y Responsabilidad Civil',
  'Maquinaria y Equipos',
  'Cumplimiento Legal',
  'Coordinación CAE',
  'Seguridad de Proyecto',
  'Otros',
] as const

export type DominioCae = (typeof DOMINIOS_CAE)[number]

// ── Modelo de dominio ──────────────────────────────────────────────────────
// Un tipo documental es la entrada del catálogo maestro. A diferencia del
// DocumentoNormativo (que vive dentro de una matriz con sus dimensiones), el
// tipo documental es la definición base reutilizable y tiene estado activo/baja.
export interface TipoDocumental {
  id: number
  codigo: string
  nombre: string
  dominio: string
  bloqueaInicio: SiNo
  aprobacion: SiNo
  ocrOpt: SiNo
  renovacionDias: number
  activo: boolean
  documentosCargados: number
}

interface TiposDocumentoTableProps {
  tipos: TipoDocumental[]
  totalTipos: number
  paginaActual: number
  totalPaginas: number
  filasPorPagina: number
  onPaginaChange?: (pagina: number) => void
  onFilasPorPaginaChange?: (filas: number) => void
  // Guardado de un tipo (alta o edición). id=0 no se usa: el componente genera
  // el id con Date.now() al crear, así la página distingue alta de edición por
  // presencia del id en su lista.
  onGuardar?: (tipo: TipoDocumental) => void
  onToggleActivo?: (id: number) => void
  onEliminar?: (id: number) => void
  readOnly?: boolean
  className?: string
}

// Estado del formulario del diálogo: subconjunto editable de TipoDocumental.
// id/activo no se editan en el formulario (id lo genera el alta, activo se
// alterna desde la fila), por eso quedan fuera de este tipo.
type FormState = {
  codigo: string
  nombre: string
  dominio: string
  bloqueaInicio: SiNo
  aprobacion: SiNo
  ocrOpt: SiNo
  renovacionDias: number
}

const FORM_INICIAL: FormState = {
  codigo: '',
  nombre: '',
  dominio: DOMINIOS_CAE[0],
  bloqueaInicio: 'N',
  aprobacion: 'N',
  ocrOpt: 'N',
  renovacionDias: 365,
}

// Columnas booleanas configurables en el formulario (mismo patrón que el wizard
// de la matriz): par campo → etiqueta para renderizar los selectores S/N.
const CAMPOS_BOOLEANOS: { key: 'bloqueaInicio' | 'aprobacion' | 'ocrOpt'; label: string }[] = [
  { key: 'bloqueaInicio', label: 'Bloquea inicio' },
  { key: 'aprobacion', label: 'Aprobación' },
  { key: 'ocrOpt', label: 'OCR opt.' },
]

/** Celda de configuración booleana: S resaltado, N atenuado.
 *  Mismo patrón visual que MatrizNormativaTable para consistencia entre vistas. */
function BooleanCell({ valor }: { valor: SiNo }) {
  return valor === 'S' ? (
    <span className="text-sm font-medium">S</span>
  ) : (
    <span className="text-sm text-muted-foreground">N</span>
  )
}

export function TiposDocumentoTable({
  tipos,
  totalTipos,
  paginaActual,
  totalPaginas,
  filasPorPagina,
  onPaginaChange,
  onFilasPorPaginaChange,
  onGuardar,
  onToggleActivo,
  onEliminar,
  readOnly = false,
  className,
}: TiposDocumentoTableProps) {
  // Estado del diálogo compartido alta/edición. `editando`:
  //   - undefined → diálogo cerrado
  //   - null      → modo alta (crear nuevo tipo)
  //   - TipoDocumental → modo edición (precarga el formulario con sus valores)
  const [editando, setEditando] = useState<TipoDocumental | null | undefined>(undefined)
  const [form, setForm] = useState<FormState>(FORM_INICIAL)

  // Booleanos inline editables por fila. Espejo local de las props para feedback
  // inmediato; cada cambio también llama a onGuardar para sincronizar la página.
  const [booleanos, setBooleanos] = useState<
    Record<number, { bloqueaInicio: SiNo; aprobacion: SiNo; ocrOpt: SiNo }>
  >(() =>
    Object.fromEntries(
      tipos.map((t) => [
        t.id,
        { bloqueaInicio: t.bloqueaInicio, aprobacion: t.aprobacion, ocrOpt: t.ocrOpt },
      ]),
    ),
  )

  // Renovación inline editable por fila. Mismo patrón que booleanos.
  const [renovaciones, setRenovaciones] = useState<Record<number, number>>(
    () => Object.fromEntries(tipos.map((t) => [t.id, t.renovacionDias])),
  )

  // Estado activo/inactivo local — espejo de tipos[].activo para que el toggle
  // funcione visualmente sin esperar a que el padre actualice las props.
  const [activoMap, setActivoMap] = useState<Record<number, boolean>>(
    () => Object.fromEntries(tipos.map((t) => [t.id, t.activo])),
  )

  // Confirmación de borrado. null → diálogo cerrado.
  const [confirmDelete, setConfirmDelete] = useState<{
    id: number
    nombre: string
    documentosCargados: number
  } | null>(null)

  const handleBooleanToggle = (
    id: number,
    campo: 'bloqueaInicio' | 'aprobacion' | 'ocrOpt',
  ) => {
    const tipo = tipos.find((t) => t.id === id)
    const current = booleanos[id] ?? {
      bloqueaInicio: tipo?.bloqueaInicio ?? ('N' as SiNo),
      aprobacion: tipo?.aprobacion ?? ('N' as SiNo),
      ocrOpt: tipo?.ocrOpt ?? ('N' as SiNo),
    }
    const next = { ...current, [campo]: current[campo] === 'S' ? 'N' : ('S' as SiNo) }
    setBooleanos((prev) => ({ ...prev, [id]: next }))
    if (tipo) onGuardar?.({ ...tipo, ...next })
  }

  const handleToggleActivoLocal = (id: number) => {
    setActivoMap((prev) => ({ ...prev, [id]: !prev[id] }))
    onToggleActivo?.(id)
  }

  const handleRenovacionChange = (id: number, value: string) => {
    setRenovaciones((prev) => ({ ...prev, [id]: Number(value) || 0 }))
  }

  const handleRenovacionBlur = (id: number) => {
    const tipo = tipos.find((t) => t.id === id)
    if (tipo) onGuardar?.({ ...tipo, renovacionDias: renovaciones[id] ?? tipo.renovacionDias })
  }

  const handleEliminarClick = (tipo: TipoDocumental) => {
    setConfirmDelete({ id: tipo.id, nombre: tipo.nombre, documentosCargados: tipo.documentosCargados })
  }

  const dialogAbierto = editando !== undefined
  const modoEdicion = editando !== null && editando !== undefined

  const abrirAlta = () => {
    setEditando(null)
    setForm(FORM_INICIAL)
  }

  const abrirEdicion = (tipo: TipoDocumental) => {
    setEditando(tipo)
    setForm({
      codigo: tipo.codigo,
      nombre: tipo.nombre,
      dominio: tipo.dominio,
      bloqueaInicio: tipo.bloqueaInicio,
      aprobacion: tipo.aprobacion,
      ocrOpt: tipo.ocrOpt,
      renovacionDias: tipo.renovacionDias,
    })
  }

  const cerrarDialogo = () => {
    setEditando(undefined)
    setForm(FORM_INICIAL)
  }

  const handleGuardar = () => {
    // Nombre y código son obligatorios; el botón ya está deshabilitado sin
    // ellos, pero revalidamos por defensa antes de notificar a la página.
    if (!form.nombre.trim() || !form.codigo.trim()) return
    const tipo: TipoDocumental = {
      // En edición conservamos el id; en alta generamos uno nuevo con Date.now()
      // para que la página lo trate como elemento adicional de su lista.
      id: modoEdicion ? editando!.id : Date.now(),
      codigo: form.codigo.trim(),
      nombre: form.nombre.trim(),
      dominio: form.dominio.trim(),
      bloqueaInicio: form.bloqueaInicio,
      aprobacion: form.aprobacion,
      ocrOpt: form.ocrOpt,
      renovacionDias: form.renovacionDias,
      // El alta nace activa; en edición conservamos el estado actual del tipo.
      activo: modoEdicion ? editando!.activo : true,
      // Un tipo recién creado no tiene documentos cargados; en edición se conserva.
      documentosCargados: modoEdicion ? editando!.documentosCargados : 0,
    }
    onGuardar?.(tipo)
    toast.success(modoEdicion ? 'Tipo de documento actualizado' : 'Tipo de documento creado')
    cerrarDialogo()
  }

  // Rango "Mostrando X-Y" derivado de la página y el tamaño server-side.
  const desde = totalTipos === 0 ? 0 : (paginaActual - 1) * filasPorPagina + 1
  const hasta = Math.min(paginaActual * filasPorPagina, totalTipos)

  const guardarDeshabilitado = !form.nombre.trim() || !form.codigo.trim()

  return (
    <Card className={cn('overflow-hidden', className)}>
      {/* Header del card: título + botón de alta */}
      <div className="flex items-center justify-between border-b px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            Catálogo de tipos documentales
          </span>
          {readOnly && (
            <span className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
              Solo lectura
            </span>
          )}
        </div>
        {!readOnly && (
          <Button size="sm" className="gap-1.5" onClick={abrirAlta}>
            <Plus className="h-4 w-4" />
            Nuevo tipo
          </Button>
        )}
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent!">
              <TableHead className="w-10 pl-5 text-xs">Nº</TableHead>
              <TableHead className="w-[280px]">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Nombre
                </span>
              </TableHead>
              <TableHead>
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Dominio
                </span>
              </TableHead>
              <TableHead className="text-center">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Bloquea
                </span>
              </TableHead>
              <TableHead className="text-center">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Aprob.
                </span>
              </TableHead>
              <TableHead className="text-center">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  OCR
                </span>
              </TableHead>
              <TableHead className="text-center">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Renov. (días)
                </span>
              </TableHead>
              <TableHead className="text-center">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Estado
                </span>
              </TableHead>
              {!readOnly && (
                <TableHead className="w-[90px] pr-5 text-center">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Acciones
                  </span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {tipos.length === 0 ? (
              <TableRow className="hover:bg-transparent!">
                <TableCell
                  colSpan={readOnly ? 8 : 9}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No hay tipos documentales configurados.
                </TableCell>
              </TableRow>
            ) : (
              tipos.map((tipo, idx) => {
                const activo = activoMap[tipo.id] ?? tipo.activo
                return (
                  <TableRow key={tipo.id} className="hover:bg-transparent!">
                    <TableCell className="pl-5 tabular-nums text-muted-foreground">
                      {(paginaActual - 1) * filasPorPagina + idx + 1}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium leading-snug">{tipo.nombre}</p>
                      <p className="text-xs text-muted-foreground">{tipo.codigo}</p>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {tipo.dominio}
                    </TableCell>
                    {(['bloqueaInicio', 'aprobacion', 'ocrOpt'] as const).map((campo) => {
                      const val = booleanos[tipo.id]?.[campo] ?? tipo[campo]
                      return (
                        <TableCell
                          key={campo}
                          className={cn(
                            'text-center',
                            !readOnly && 'cursor-pointer transition-colors hover:bg-muted/30',
                          )}
                          onClick={readOnly ? undefined : () => handleBooleanToggle(tipo.id, campo)}
                          title={readOnly ? undefined : 'Clic para alternar S / N'}
                        >
                          <BooleanCell valor={val} />
                        </TableCell>
                      )
                    })}
                    <TableCell className="text-center tabular-nums">
                      {readOnly ? (
                        <span className="text-sm">
                          {renovaciones[tipo.id] ?? tipo.renovacionDias}
                        </span>
                      ) : (
                        <Input
                          type="number"
                          value={renovaciones[tipo.id] ?? tipo.renovacionDias}
                          onChange={(e) => handleRenovacionChange(tipo.id, e.target.value)}
                          onBlur={() => handleRenovacionBlur(tipo.id)}
                          className="h-7 w-20 text-center text-sm"
                        />
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {activo ? (
                        <span
                          className="rounded-full px-2 py-0.5 text-xs font-semibold"
                          style={{ backgroundColor: '#dcfce7', color: '#166534' }}
                        >
                          Activo
                        </span>
                      ) : (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          Inactivo
                        </span>
                      )}
                    </TableCell>
                    {!readOnly && <TableCell className="pr-5">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          title="Editar tipo"
                          onClick={() => abrirEdicion(tipo)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={cn(
                            'h-7 w-7',
                            activo ? 'hover:text-destructive' : 'hover:text-green-600',
                          )}
                          title={activo ? 'Desactivar tipo' : 'Activar tipo'}
                          onClick={() => handleToggleActivoLocal(tipo.id)}
                        >
                          <Power className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 hover:text-destructive"
                          title="Eliminar tipo"
                          onClick={() => handleEliminarClick(tipo)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>}
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* ── Footer: contador y paginación ─────────────────────────────────── */}
      <div className="flex flex-col gap-4 border-t px-5 py-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">
            Mostrando {desde}-{hasta} de {totalTipos} tipos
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

      {/* ── Diálogo compartido alta / edición ─────────────────────────────── */}
      <Dialog
        open={dialogAbierto}
        onOpenChange={(open) => {
          if (!open) cerrarDialogo()
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {modoEdicion ? 'Editar tipo documental' : 'Nuevo tipo documental'}
            </DialogTitle>
            <DialogDescription>
              {modoEdicion
                ? 'Los cambios afectan a todas las matrices donde esté asignado.'
                : 'Una vez creado, podrás asignarlo desde la pestaña Matriz normativa.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Identificación */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tipo-nombre">Nombre *</Label>
                <Input
                  id="tipo-nombre"
                  placeholder="Ej. Certificado de Seguridad"
                  value={form.nombre}
                  onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tipo-codigo">Código *</Label>
                <Input
                  id="tipo-codigo"
                  placeholder="Ej. DOC-EP-030"
                  value={form.codigo}
                  onChange={(e) => setForm((p) => ({ ...p, codigo: e.target.value }))}
                />
              </div>
            </div>

            {/* Dominio */}
            <div className="space-y-1.5">
              <Label>Dominio</Label>
              <Select
                value={form.dominio}
                onValueChange={(v) => setForm((p) => ({ ...p, dominio: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un dominio" />
                </SelectTrigger>
                <SelectContent>
                  {DOMINIOS_CAE.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Configuración: booleanos + renovación */}
            <div className="grid grid-cols-2 gap-2">
              {CAMPOS_BOOLEANOS.map(({ key, label }) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded border px-3 py-2"
                >
                  <span className="text-sm">{label}</span>
                  <Select
                    value={form[key]}
                    onValueChange={(v) => setForm((p) => ({ ...p, [key]: v as SiNo }))}
                  >
                    <SelectTrigger className="h-7 w-20 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="S">S</SelectItem>
                      <SelectItem value="N">N</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              ))}
              <div className="flex items-center justify-between rounded border px-3 py-2">
                <span className="text-sm">Renovación (días)</span>
                <Input
                  type="number"
                  value={form.renovacionDias}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      renovacionDias: Number(e.target.value) || 0,
                    }))
                  }
                  className="h-7 w-20 text-center text-sm"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={cerrarDialogo}>
              Cancelar
            </Button>
            <Button onClick={handleGuardar} disabled={guardarDeshabilitado}>
              {modoEdicion ? 'Guardar cambios' : 'Crear tipo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── AlertDialog de eliminación ─────────────────────────────────────── */}
      <AlertDialog
        open={confirmDelete !== null}
        onOpenChange={(open) => { if (!open) setConfirmDelete(null) }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmDelete?.documentosCargados && confirmDelete.documentosCargados > 0
                ? 'No se puede eliminar el tipo documental'
                : '¿Eliminar tipo documental?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDelete?.documentosCargados && confirmDelete.documentosCargados > 0 ? (
                <>
                  <strong>{confirmDelete.nombre}</strong> tiene{' '}
                  <strong>{confirmDelete.documentosCargados}</strong> documento
                  {confirmDelete.documentosCargados !== 1 ? 's' : ''} cargado
                  {confirmDelete.documentosCargados !== 1 ? 's' : ''} por proveedores.
                  Elimina primero los documentos asociados antes de borrar este tipo.
                </>
              ) : (
                <>
                  Se eliminará <strong>{confirmDelete?.nombre}</strong> del catálogo. Esta
                  acción no se puede deshacer y eliminará también sus asignaciones en matrices
                  normativas.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmDelete(null)}>
              {confirmDelete?.documentosCargados && confirmDelete.documentosCargados > 0
                ? 'Entendido'
                : 'Cancelar'}
            </AlertDialogCancel>
            {(!confirmDelete?.documentosCargados || confirmDelete.documentosCargados === 0) && (
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => {
                  if (confirmDelete) {
                    onEliminar?.(confirmDelete.id)
                    toast.success('Tipo de documento eliminado')
                  }
                  setConfirmDelete(null)
                }}
              >
                Eliminar
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
