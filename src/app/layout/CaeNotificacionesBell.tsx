/**
 * BR-21: campana de notificaciones in-app que vive en el topbar del Portal CAE.
 *
 * - Polling cada 30 s con staleTime: 0 para evitar que el QueryClient global
 *   (staleTime 5 min en App.tsx) cancele el refetch.
 * - Click en una notificación → PATCH /leer y refresh inmediato del listado.
 * - El backend devuelve hasta 50 elementos no leídos ordenados por fec_evento DESC.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import {
  getNotificacionesUnread,
  marcarNotificacionLeida,
  marcarTodasNotificacionesLeidas,
} from '@shared/services/notificacionesApi';

const SEVERIDAD_CLASS: Record<string, string> = {
  CRITICA: 'text-destructive',
  ALTA: 'text-destructive',
  MODERADA: 'text-warning',
  INFO: 'text-muted-foreground',
};

export function CaeNotificacionesBell() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: notificaciones = [] } = useQuery({
    queryKey: ['notificaciones-unread'],
    queryFn: getNotificacionesUnread,
    staleTime: 0,
    refetchInterval: 30_000,
  });

  const leerMutation = useMutation({
    mutationFn: marcarNotificacionLeida,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notificaciones-unread'] }),
  });

  const marcarTodasMutation = useMutation({
    mutationFn: marcarTodasNotificacionesLeidas,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notificaciones-unread'] }),
  });

  const count = notificaciones.length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="size-4" />
          {count > 0 && (
            <Badge className="absolute -top-1 -right-1 size-4 flex items-center justify-center p-0 text-[10px] bg-destructive text-destructive-foreground">
              {count > 99 ? '99+' : count}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>
          Notificaciones {count > 0 && `(${count})`}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {count > 0 && (
          <div className="flex justify-end px-2 py-1 border-b">
            <Button
              variant="ghost"
              size="sm"
              disabled={marcarTodasMutation.isPending}
              onClick={() => marcarTodasMutation.mutate()}
            >
              {marcarTodasMutation.isPending ? 'Marcando...' : 'Marcar todas leídas'}
            </Button>
          </div>
        )}
        {count === 0 ? (
          <div className="py-4 text-center text-sm text-muted-foreground">
            Sin notificaciones pendientes
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto">
            {notificaciones.map((n) => (
              <DropdownMenuItem
                key={n.id}
                className="flex flex-col items-start gap-0.5 cursor-pointer py-2"
                onClick={() => {
                  leerMutation.mutate(n.id);
                  if (n.urlDestino) {
                    navigate(n.urlDestino);
                  }
                }}
              >
                <span
                  className={cn(
                    'text-xs font-semibold',
                    SEVERIDAD_CLASS[n.severidad] ?? 'text-muted-foreground',
                  )}
                >
                  {n.tipo.replace(/_/g, ' ')}
                </span>
                <span className="text-sm leading-snug">{n.titulo}</span>
                {n.nombreProveedor && (
                  <span className="text-xs text-muted-foreground">{n.nombreProveedor}</span>
                )}
                {n.tipoDocumento && (
                  <span className="text-xs text-muted-foreground">{n.tipoDocumento}</span>
                )}
                {n.fecVencimientoDoc && (
                  <span className="text-xs text-muted-foreground">
                    Vence {new Date(n.fecVencimientoDoc).toLocaleDateString('es-ES')}
                  </span>
                )}
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
