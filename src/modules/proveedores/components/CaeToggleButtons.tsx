import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { formatApiError } from '@shared/utils';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  activarCae,
  desactivarCae,
  type ActivarCaeRequest,
  type DesactivarCaeRequest,
} from '@shared/services/cae';

interface CaeToggleButtonsProps {
  proveedorId: string | number;
  /** Valor Oracle APLICA_CAE. 'Y' = CAE activo. null se trata como 'N'. */
  aplicaCae: string | null | undefined;
  /** Callback para invalidar queries de la ficha tras mutación exitosa. */
  onMutationSuccess: () => Promise<void>;
}

export function CaeToggleButtons({
  proveedorId,
  aplicaCae,
  onMutationSuccess,
}: CaeToggleButtonsProps) {
  const caeActivo = aplicaCae === 'Y';

  // --- HU-24: Activar CAE ---
  const [activarOpen, setActivarOpen] = useState(false);
  const [nivelRiesgo, setNivelRiesgo] = useState<ActivarCaeRequest['codNivelRiesgo'] | ''>('');

  const activarMutation = useMutation({
    mutationFn: () =>
      activarCae(proveedorId, {
        codNivelRiesgo: nivelRiesgo as ActivarCaeRequest['codNivelRiesgo'],
      }),
    onSuccess: () => {
      setActivarOpen(false);
      setNivelRiesgo('');
      toast.success('CAE activado correctamente.');
      return onMutationSuccess();
    },
    onError: (error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      const errorCode = (error as { response?: { data?: { errorCode?: string } } })?.response?.data?.errorCode;
      if (status === 409 || errorCode === 'CAE_ALREADY_ACTIVE') {
        toast.error('El CAE del proveedor ya está activo.');
      } else {
        toast.error(formatApiError(error, { fallback: 'No se pudo activar el CAE.' }));
      }
    },
  });

  // --- HU-29: Desactivar CAE ---
  const [desactivarOpen, setDesactivarOpen] = useState(false);
  const [motivoDesactivar, setMotivoDesactivar] = useState('');

  const desactivarMutation = useMutation({
    mutationFn: () =>
      desactivarCae(proveedorId, {
        motivo: motivoDesactivar.trim() || null,
      } satisfies DesactivarCaeRequest),
    onSuccess: () => {
      setDesactivarOpen(false);
      setMotivoDesactivar('');
      toast.success('CAE desactivado correctamente.');
      return onMutationSuccess();
    },
    onError: (error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      const errorCode = (error as { response?: { data?: { errorCode?: string } } })?.response?.data?.errorCode;
      if (status === 409 || errorCode === 'CAE_ALREADY_INACTIVE') {
        toast.error('El CAE del proveedor ya está desactivado.');
      } else {
        toast.error(formatApiError(error, { fallback: 'No se pudo desactivar el CAE.' }));
      }
    },
  });

  return (
    <>
      {!caeActivo && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => setActivarOpen(true)}
        >
          Activar CAE
        </Button>
      )}

      {caeActivo && (
        <Button
          size="sm"
          variant="outline"
          className="text-destructive border-destructive hover:bg-destructive/10"
          onClick={() => setDesactivarOpen(true)}
        >
          Desactivar CAE
        </Button>
      )}

      {/* Dialog HU-24: selección de nivel de riesgo */}
      <Dialog
        open={activarOpen}
        onOpenChange={(open) => {
          if (!open) {
            setActivarOpen(false);
            setNivelRiesgo('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Activar CAE del proveedor</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="nivel-riesgo-cae">Nivel de riesgo</Label>
              <Select
                value={nivelRiesgo}
                onValueChange={(v) =>
                  setNivelRiesgo(v as ActivarCaeRequest['codNivelRiesgo'])
                }
              >
                <SelectTrigger id="nivel-riesgo-cae">
                  <SelectValue placeholder="Selecciona un nivel..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A">A — Riesgo alto</SelectItem>
                  <SelectItem value="B">B — Riesgo medio-alto</SelectItem>
                  <SelectItem value="C">C — Riesgo medio-bajo</SelectItem>
                  <SelectItem value="D">D — Riesgo bajo</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setActivarOpen(false);
                setNivelRiesgo('');
              }}
            >
              Cancelar
            </Button>
            <Button
              disabled={!nivelRiesgo || activarMutation.isPending}
              onClick={() => activarMutation.mutate()}
            >
              {activarMutation.isPending ? 'Activando...' : 'Activar CAE'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog HU-29: desactivar CAE */}
      <Dialog
        open={desactivarOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDesactivarOpen(false);
            setMotivoDesactivar('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Desactivar CAE del proveedor</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <p className="text-sm text-muted-foreground">
              El proveedor dejará de tener CAE activo. Las solicitudes de
              documentación existentes se conservarán y seguirán siendo visibles.
            </p>
            <div className="flex flex-col gap-2">
              <Label htmlFor="motivo-desactivar">
                Motivo{' '}
                <span className="text-muted-foreground font-normal">(opcional)</span>
              </Label>
              <Textarea
                id="motivo-desactivar"
                maxLength={500}
                rows={3}
                value={motivoDesactivar}
                onChange={(e) => setMotivoDesactivar(e.target.value)}
                placeholder="Indica el motivo de la desactivación (máx. 500 caracteres)..."
              />
              <span className="text-xs text-muted-foreground text-right">
                {motivoDesactivar.length}/500
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDesactivarOpen(false);
                setMotivoDesactivar('');
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={desactivarMutation.isPending}
              onClick={() => desactivarMutation.mutate()}
            >
              {desactivarMutation.isPending ? 'Desactivando...' : 'Desactivar CAE'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
