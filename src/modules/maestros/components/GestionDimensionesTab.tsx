import { useState } from 'react'
import { toast } from 'sonner'
import { Pencil, Plus, Power, SearchX } from 'lucide-react'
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { DIMENSIONES_INICIALES, type DimensionCAE } from '../dimensiones.mock'

// ── Props ─────────────────────────────────────────────────────────────────────

interface GestionDimensionesTabProps {
  /** true si el rol es PRL (equipo técnico, no admin): oculta acciones y creación. */
  readOnly?: boolean
}

const EMPTY: Omit<DimensionCAE, 'id'> = { codigo: '', label: '', activo: true, protected: false }

export function GestionDimensionesTab({ readOnly = false }: GestionDimensionesTabProps) {
  const [items, setItems] = useState<DimensionCAE[]>(DIMENSIONES_INICIALES)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<DimensionCAE | null>(null)
  const [form, setForm] = useState<Omit<DimensionCAE, 'id'>>(EMPTY)
  const [toggleTarget, setToggleTarget] = useState<DimensionCAE | null>(null)

  function openNew() {
    setEditTarget(null)
    setForm(EMPTY)
    setDialogOpen(true)
  }

  function openEdit(d: DimensionCAE) {
    setEditTarget(d)
    setForm({ codigo: d.codigo, label: d.label, activo: d.activo, protected: d.protected })
    setDialogOpen(true)
  }

  function handleSave() {
    if (!form.codigo.trim() || !form.label.trim()) return
    if (editTarget) {
      // Solo se edita el label; el código es readonly.
      const updated = items.map((i) =>
        i.id === editTarget.id ? { ...i, label: form.label } : i,
      )
      setItems(updated)
      toast.success(`Dimensión ${editTarget.codigo} actualizada`)
    } else {
      const codigo = form.codigo.trim().toUpperCase()
      const nueva: DimensionCAE = {
        id: `dim-${Date.now()}`,
        codigo,
        label: form.label.trim(),
        activo: true,
        protected: false,
      }
      const updated = [...items, nueva]
      setItems(updated)
      toast.success(`Dimensión ${codigo} creada`)
    }
    setDialogOpen(false)
  }

  function handleToggle() {
    if (!toggleTarget) return
    const updated = items.map((i) =>
      i.id === toggleTarget.id ? { ...i, activo: !i.activo } : i,
    )
    setItems(updated)
    const estado = !toggleTarget.activo ? 'activada' : 'desactivada'
    toast.success(`Dimensión ${toggleTarget.codigo} ${estado}`)
    setToggleTarget(null)
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-base font-semibold">Gestionar dimensiones</h2>
          <p className="text-sm text-muted-foreground">
            Dimensiones sobre las que se organiza la documentación del portal. La dimensión
            Proveedor está protegida y no puede modificarse.
          </p>
        </div>

        {!readOnly && (
          <div className="flex justify-end">
            <Button size="sm" onClick={openNew}>
              <Plus className="mr-1.5 h-4 w-4" />
              Nueva dimensión
            </Button>
          </div>
        )}

        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead className="w-40 text-xs font-semibold uppercase tracking-wide">
                  Código
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wide">
                  Nombre
                </TableHead>
                <TableHead className="w-28 text-xs font-semibold uppercase tracking-wide">
                  Estado
                </TableHead>
                {!readOnly && (
                  <TableHead className="w-24 text-right text-xs font-semibold uppercase tracking-wide">
                    Acciones
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={readOnly ? 3 : 4} className="py-10 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <SearchX className="h-8 w-8" />
                      <span className="text-sm font-medium">Sin resultados</span>
                      <span className="text-xs">No hay dimensiones definidas.</span>
                    </div>
                  </TableCell>
                </TableRow>
              )}
              {items.map((d) => (
                <TableRow key={d.id} className={cn('hover:bg-muted/20', !d.activo && 'opacity-50')}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-medium">{d.codigo}</span>
                      {d.protected && (
                        <Badge
                          variant="outline"
                          className="border-[#003399]/20 bg-[#003399]/10 text-[#003399]"
                        >
                          Protegida
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{d.label}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        d.activo
                          ? 'border-emerald-200 bg-emerald-100 text-emerald-700'
                          : 'border-transparent bg-muted text-muted-foreground opacity-50'
                      }
                    >
                      {d.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  {!readOnly && (
                    <TableCell className="text-right">
                      {!d.protected && (
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Editar"
                            onClick={() => openEdit(d)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className={cn(
                              'h-8 w-8',
                              d.activo ? 'text-muted-foreground' : 'text-emerald-600',
                            )}
                            title={d.activo ? 'Desactivar' : 'Activar'}
                            onClick={() => setToggleTarget(d)}
                          >
                            <Power className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="border-t px-4 py-2">
            <span className="text-xs text-muted-foreground">
              {items.filter((d) => d.activo).length} activa
              {items.filter((d) => d.activo).length === 1 ? '' : 's'} · {items.length} total
            </span>
          </div>
        </Card>
      </div>

      {/* Dialog crear / editar */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editTarget ? 'Editar dimensión' : 'Nueva dimensión'}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="dim-codigo">Código</Label>
              <Input
                id="dim-codigo"
                value={form.codigo}
                onChange={(e) => setForm((f) => ({ ...f, codigo: e.target.value }))}
                placeholder="EJ. CONTRATO"
                disabled={!!editTarget}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="dim-label">Nombre</Label>
              <Input
                id="dim-label"
                value={form.label}
                onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                placeholder="Nombre de la dimensión"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={!form.codigo.trim() || !form.label.trim()}>
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AlertDialog toggle activo */}
      <AlertDialog open={!!toggleTarget} onOpenChange={(o) => !o && setToggleTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {toggleTarget?.activo ? 'Desactivar' : 'Activar'} dimensión
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toggleTarget?.activo
                ? `La dimensión ${toggleTarget?.codigo} dejará de estar disponible para clasificar documentación.`
                : `La dimensión ${toggleTarget?.codigo} volverá a estar disponible para clasificar documentación.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleToggle}>Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
