import { useState } from 'react'
import { toast } from 'sonner'
import { Pencil } from 'lucide-react'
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
import type { NivelRiesgo } from '../types'

interface NivelesRiesgoTableProps {
  niveles: NivelRiesgo[]
  readOnly?: boolean
  /** TODO: reemplazar con mutación BFF — PUT /bff/maestros/niveles-riesgo/:id */
  onChange?: (niveles: NivelRiesgo[]) => void
}

const NIVEL_BADGE: Record<string, string> = {
  A: 'border-red-300 bg-red-50 text-red-700',
  B: 'border-amber-300 bg-amber-50 text-amber-700',
  C: 'border-blue-200 bg-blue-50 text-blue-700',
  D: 'border-slate-200 bg-slate-50 text-slate-600',
}

export function NivelesRiesgoTable({ niveles, readOnly = false, onChange }: NivelesRiesgoTableProps) {
  const [items, setItems] = useState<NivelRiesgo[]>(niveles)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<NivelRiesgo | null>(null)
  const [form, setForm] = useState({ etiqueta: '', descripcion: '' })

  function openEdit(nivel: NivelRiesgo) {
    setEditTarget(nivel)
    setForm({ etiqueta: nivel.etiqueta, descripcion: nivel.descripcion })
    setDialogOpen(true)
  }

  function handleSave() {
    if (!editTarget || !form.etiqueta.trim()) return
    const updated = items.map((n) =>
      n.id === editTarget.id ? { ...n, ...form } : n,
    )
    setItems(updated)
    onChange?.(updated)
    toast.success(`Nivel ${editTarget.id} actualizado`)
    setDialogOpen(false)
  }

  return (
    <>
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="w-20 text-xs font-semibold uppercase tracking-wide">Nivel</TableHead>
              <TableHead className="w-44 text-xs font-semibold uppercase tracking-wide">Etiqueta</TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">Descripción</TableHead>
              {!readOnly && (
                <TableHead className="w-20 text-right text-xs font-semibold uppercase tracking-wide">
                  Acciones
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((n) => (
              <TableRow key={n.id} className="hover:bg-muted/20">
                <TableCell>
                  <Badge
                    variant="outline"
                    className={cn('font-bold text-sm', NIVEL_BADGE[n.id] ?? 'border-slate-200')}
                  >
                    {n.id}
                  </Badge>
                </TableCell>
                <TableCell className="font-medium">{n.etiqueta}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{n.descripcion}</TableCell>
                {!readOnly && (
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Editar"
                      onClick={() => openEdit(n)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="border-t px-4 py-2">
          <span className="text-xs text-muted-foreground">
            {items.length} niveles · los identificadores A–D son fijos por normativa
          </span>
        </div>
      </Card>

      {/* Dialog editar */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar nivel {editTarget?.id}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="etiqueta">Etiqueta</Label>
              <Input
                id="etiqueta"
                value={form.etiqueta}
                onChange={(e) => setForm((f) => ({ ...f, etiqueta: e.target.value }))}
                placeholder="A - Crítico"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="descripcion">Descripción</Label>
              <Input
                id="descripcion"
                value={form.descripcion}
                onChange={(e) => setForm((f) => ({ ...f, descripcion: e.target.value }))}
                placeholder="Descripción del nivel de riesgo"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={!form.etiqueta.trim()}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
