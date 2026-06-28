import { useLocation } from 'react-router-dom';
import { useAuth } from '@app/providers/AuthProvider/useAuth';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { CaeNotificacionesBell } from './CaeNotificacionesBell';

// ---------------------------------------------------------------------------
// Mapeo de rutas → títulos de página (UI-SPEC §Navigation Contract)
// ---------------------------------------------------------------------------
function titleFromPath(pathname: string): string {
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/proveedores') return 'Proveedores';
  if (pathname === '/alertas') return 'Alertas';
  if (pathname === '/maestros/tipos-documento') return 'Tipos de documento';
  if (pathname === '/maestros/tecnicos') return 'Técnicos PRL';
  if (pathname === '/maestros/configuracion') return 'Configuración';
  if (/^\/proveedores\/[^/]+$/.test(pathname)) return 'Ficha del proveedor';
  return 'Portal CAE';
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || name === '') return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function primaryRole(roles?: string[]): string | undefined {
  if (!roles?.length) return undefined;
  const priority = ['cae-admin', 'cae-equipo-prl'];
  return priority.find((r) => roles.includes(r)) ?? roles[0];
}

function rolLabel(role?: string): string {
  if (role === 'cae-admin') return 'Admin';
  if (role === 'cae-equipo-prl') return 'Equipo PRL';
  return role ?? '';
}

// ---------------------------------------------------------------------------
// Componente CaeTopbar
// ---------------------------------------------------------------------------
export function CaeTopbar() {
  const { user, logout } = useAuth();
  const nombreUsuarioActivo = user?.displayName ?? '';
  const pathname = useLocation().pathname;
  const pageTitle = titleFromPath(pathname);

  const env = import.meta.env.VITE_APP_ENV as string;
  const isProd = env === 'prod';

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />

      <h1 className="text-sm font-semibold flex-1 truncate">{pageTitle}</h1>

      <div className="ml-auto flex items-center gap-3">
        {!isProd && (
          <Badge className="bg-warning/15 text-warning-foreground border-warning/30">
            {env?.toUpperCase() ?? 'DEV'}
          </Badge>
        )}

        <CaeNotificacionesBell />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Avatar className="size-8 cursor-pointer">
              <AvatarFallback className="text-xs">
                {initials(nombreUsuarioActivo)}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">{user?.displayName ?? '—'}</span>
              <span className="text-xs text-muted-foreground font-normal">{user?.email ?? ''}</span>
              <span className="text-xs text-muted-foreground font-normal">
                {rolLabel(primaryRole(user?.roles))}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive cursor-pointer"
              onClick={() => void logout()}
            >
              Cerrar sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
