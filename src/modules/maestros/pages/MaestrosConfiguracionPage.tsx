import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { sincronizarOracle, evaluarDesbloqueos, type SyncResult } from '@shared/services/cae';

function syncToastMsg(result: SyncResult): string {
  const p = result.proveedoresSincronizados;
  const d = result.documentosSincronizados;
  const ms = result.duracionMs;
  if (p == null && d == null) return 'Sincronización con Oracle completada';
  const parts: string[] = [];
  if (p != null) parts.push(`${p} proveedor(es)`);
  if (d != null) parts.push(`${d} documento(s)`);
  const time = ms != null ? ` (${ms}ms)` : '';
  return `Sincronizados: ${parts.join(', ')}${time}`;
}

export function MaestrosConfiguracionPage() {
  const queryClient = useQueryClient();

  const syncMutation = useMutation({
    mutationFn: sincronizarOracle,
    onSuccess: (result) => {
      toast.success(syncToastMsg(result));
      queryClient.invalidateQueries({ queryKey: ['proveedores'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      queryClient.invalidateQueries({ queryKey: ['alertas'] });
    },
    onError: () => toast.error('Error al sincronizar con Oracle'),
  });

  const desbloqueosMutation = useMutation({
    mutationFn: evaluarDesbloqueos,
    onSuccess: (data) => {
      toast.success(`${data.cerrados} bloqueo(s) cerrado(s) automáticamente`);
      queryClient.invalidateQueries({ queryKey: ['proveedores'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
    onError: () => toast.error('Error al evaluar desbloqueos'),
  });

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sincronización Oracle</CardTitle>
          <CardDescription>Fuerza la sincronización inmediata de datos desde Oracle ADB.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
            variant="outline"
          >
            {syncMutation.isPending ? 'Sincronizando...' : 'Sincronizar ahora'}
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bloqueos financieros</CardTitle>
          <CardDescription>Evalúa proveedores que podrían ser desbloqueados según el estado actual de documentos.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={() => desbloqueosMutation.mutate()}
            disabled={desbloqueosMutation.isPending}
            variant="outline"
          >
            {desbloqueosMutation.isPending ? 'Evaluando...' : 'Evaluar desbloqueos pendientes'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
