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
import type { EscenarioCAE } from '../types'

interface EscenarioCaeTableProps {
  escenarios: EscenarioCAE[]
  readOnly?: boolean
  /** TODO: reemplazar con mutación BFF — PUT /bff/maestros/escenarios */
  onChange?: (escenarios: EscenarioCAE[]) => void
}

const EMPTY: Omit<EscenarioCAE, 'id'> = { codigo: '', label: '', activo: true }

function nextCodigo(escenarios: EscenarioCAE[]): string {
  const nums = escenarios
    .map((e) => parseInt(e.codigo.replace('SC-P', ''), 10))
    .filter((n) => !isNaN(n))
  const next = nums.length ? Math.max(...nums) + 1 : 1
  return `SC-P${String(next).padStart(2, '0')}`
}

export function EscenarioCaeTable({ escenarios, readOnly = false, onChange }: EscenarioCaeTableProps) {
  const [items, setItems] = useState<EscenarioCAE[]>(escenarios)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<EscenarioCAE | null>(null)
  const [form, setForm] = useState<Omit<EscenarioCAE, 'id'>>(EMPTY)
  const [toggleTarget, setToggleTarget] = useState<EscenarioCAE | null>(null)

  function openNew() {
    setEditTarget(null)
    setForm({ ...EMPTY, codigo: nextCodigo(items) })
    setDialogOpen(true)
  }

  function openEdit(e: EscenarioCAE) {
    setEditTarget(e)
    setForm({ codigo: e.codigo, label: e.label, activo: e.activo })
    setDialogOpen(true)
  }

  function handleSave() {
    if (!form.codigo.trim() || !form.label.trim()) return
    if (editTarget) {
      const updated = items.map((i) =>
        i.id === editTarget.id ? { ...i, ...form } : i,
      )
      setItems(updated)
      onChange?.(updated)
      toast.success(`Escenario ${form.codigo} actualizado`)
    } else {
      const nuevo: EscenarioCAE = { id: form.codigo, ...form }
      const updated = [...items, nuevo]
      setItems(updated)
      onChange?.(updated)
      toast.success(`Escenario ${form.codigo} creado`)
    }
    setDialogOpen(false)
  }

  function handleToggle() {
    if (!toggleTarget) return
    const updated = items.map((i) =>
      i.id === toggleTarget.id ? { ...i, activo: !i.activo } : i,
    )
    setItems(updated)
    onChange?.(updated)
    const estado = !toggleTarget.activo ? 'activado' : 'desactivado'
    toast.success(`Escenario ${toggleTarget.codigo} ${estado}`)
    setToggleTarget(null)
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        {!readOnly && (
          <div className="flex justify-end">
            <Button size="sm" onClick={openNew}>
              <Plus className="mr-1.5 h-4 w-4" />
              Nuevo escenario
            </Button>
          </div>
        )}

        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead className="w-28 text-xs font-semibold uppercase tracking-wide">Código</TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wide">Descripción</TableHead>
                <TableHead className="w-28 text-xs font-semibold uppercase tracking-wide">Estado</TableHead>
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
                      <span className="text-xs">Sin escenarios que coincidan con los filtros aplicados.</span>
                    </div>
                  </TableCell>
                </TableRow>
              )}
              {items.map((e) => (
                <TableRow key={e.id} className={cn('hover:bg-muted/20', !e.activo && 'opacity-50')}>
                  <TableCell className="font-mono text-sm font-medium">{e.codigo}</TableCell>
                  <TableCell>{e.label}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        e.activo
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-50 text-slate-500'
                      }
                    >
                      {e.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  {!readOnly && (
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="Editar"
                          onClick={() => openEdit(e)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={cn('h-8 w-8', e.activo ? 'text-muted-foreground' : 'text-emerald-600')}
                          title={e.activo ? 'Desactivar' : 'Activar'}
                          onClick={() => setToggleTarget(e)}
                        >
                          <Power className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="border-t px-4 py-2">
            <span className="text-xs text-muted-foreground">
              {items.filter((e) => e.activo).length} activos · {items.length} total
            </span>
          </div>
        </Card>
      </div>

      {/* Dialog crear / editar */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editTarget ? 'Editar escenario' : 'Nuevo escenario'}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="codigo">Código</Label>
              <Input
                id="codigo"
                value={form.codigo}
                onChange={(e) => setForm((f) => ({ ...f, codigo: e.target.value }))}
                placeholder="SC-P08"
                disabled={!!editTarget}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="label">Descripción</Label>
              <Input
                id="label"
                value={form.label}
                onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                placeholder="Descripción del escenario CAE"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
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
              {toggleTarget?.activo ? 'Desactivar' : 'Activar'} escenario
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toggleTarget?.activo
                ? `El escenario ${toggleTarget?.codigo} dejará de estar disponible en la Matriz Normativa.`
                : `El escenario ${toggleTarget?.codigo} volverá a estar disponible en la Matriz Normativa.`}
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
