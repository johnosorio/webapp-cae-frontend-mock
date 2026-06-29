import {
  BellRing,
  Building2,
  LayoutDashboard,
  Settings2,
  ShieldAlert,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@app/providers/AuthProvider/useAuth';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar';

// ---------------------------------------------------------------------------
// Mapeo de roles BFF → RolUsuario interno
// RESEARCH §Pitfall 3: user.roles del BFF contiene "cae-equipo-prl" / "cae-admin"
// — NO "PRL" / "ADMIN". El default a 'PRL' es safe-by-default (rol más restrictivo).
// ---------------------------------------------------------------------------
type RolUsuario = 'PRL' | 'ADMIN';

const BFF_ROL_MAP: Record<string, RolUsuario> = {
  'cae-admin': 'ADMIN',
  'cae-equipo-prl': 'PRL',
};

function mapBffRoles(roles?: string[]): RolUsuario {
  if (!roles?.length) return 'PRL';
  for (const role of ['cae-admin', 'cae-equipo-prl'] as const) {
    if (roles.includes(role)) return BFF_ROL_MAP[role];
  }
  return 'PRL';
}

// ---------------------------------------------------------------------------
// Items de navegación (UI-SPEC §Navigation Contract)
// ---------------------------------------------------------------------------
interface NavItem {
  title: string;
  url: string;
  icon: React.ElementType;
  roles: RolUsuario[];
}

const NAV_PRINCIPAL: NavItem[] = [
  { title: 'Panel de control', url: '/dashboard', icon: LayoutDashboard, roles: ['PRL', 'ADMIN'] },
  { title: 'Proveedores', url: '/proveedores', icon: Building2, roles: ['PRL', 'ADMIN'] },
  { title: 'Alertas', url: '/alertas', icon: BellRing, roles: ['PRL', 'ADMIN'] },
  // Bloqueos vive como filtro de la tabla de proveedores (?bloqueo=true). Se
  // expone como entrada propia solo para ADMIN porque es el rol que opera
  // sobre las acciones de desbloqueo manual y revisión de bloqueos.
  { title: 'Bloqueos', url: '/proveedores?bloqueo=true', icon: ShieldAlert, roles: ['ADMIN'] },
];

// La sección Administración del sidebar concentra todas las pantallas de
// "Maestros" en una única entrada. La navegación interna entre tipos de
// documento, técnicos, configuración, documentación, estado y logs ocurre
// a través del tab-nav horizontal del propio MaestrosPage — duplicar las
// secciones aquí provocaba duplicación visual cuando un admin entraba a
// /maestros/*.
const NAV_ADMIN: NavItem[] = [
  { title: 'Configuración', url: '/maestros/tipos-documento', icon: Settings2, roles: ['ADMIN'] },
];

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------
export function CaeSidebar() {
  const { user } = useAuth();
  const rolActivo = mapBffRoles(user?.roles);
  const location = useLocation();
  const pathname = location.pathname;
  const { setOpenMobile, state } = useSidebar();
  const isCollapsed = state === 'collapsed';

  const filteredPrincipal = NAV_PRINCIPAL.filter((item) =>
    item.roles.includes(rolActivo),
  );
  const filteredAdmin = NAV_ADMIN.filter((item) =>
    item.roles.includes(rolActivo),
  );

  return (
    <Sidebar collapsible="icon">
      {/* Header — logo expandido / icono colapsado */}
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild className="hover:bg-muted/40 active:bg-muted/40 data-[state=open]:hover:bg-muted/40">
              <Link to="/dashboard" onClick={() => setOpenMobile(false)}>
                {isCollapsed ? (
                  /* SVG inline Thinkia colapsado */
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 32 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-label="Thinkia"
                  >
                    <rect width="32" height="32" rx="6" fill="#003399" />
                    <text
                      x="16"
                      y="22"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="16"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
                    >
                      T
                    </text>
                  </svg>
                ) : (
                  <div className="flex flex-col gap-0.5">
                    <img
                      src="/logo-ontime.svg"
                      alt="Ontime"
                      className="h-6 w-auto"
                    />
                    <span className="text-[10px] text-muted-foreground">
                      Portal CAE
                    </span>
                  </div>
                )}
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {/* Sección Principal — PRL + ADMIN */}
        {filteredPrincipal.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Principal</SidebarGroupLabel>
            <SidebarMenu>
              {filteredPrincipal.map((item) => {
                const Icon = item.icon;
                // Bloqueos comparte ruta base con Proveedores pero usa
                // ?bloqueo=true como discriminante visual. Hay que comparar
                // pathname+search para no marcar ambas entradas activas a la vez.
                const isActive = item.url.includes('?')
                  ? pathname + location.search === item.url
                  : pathname === item.url && !location.search.includes('bloqueo=true');
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.title}
                    >
                      <Link to={item.url} onClick={() => setOpenMobile(false)}>
                        <Icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        )}

        {/* Sección Administración — solo ADMIN */}
        {filteredAdmin.length > 0 && (
          <>
            <SidebarSeparator />
            <SidebarGroup>
              <SidebarGroupLabel>Administración</SidebarGroupLabel>
              <SidebarMenu>
                {filteredAdmin.map((item) => {
                  const Icon = item.icon;
                  // "Configuración" apunta a /maestros/tipos-documento pero debe
                  // permanecer activa mientras el usuario navega entre tabs internos
                  // (/maestros/tecnicos, /maestros/logs-db, /maestros/alertas-scheduler…).
                  // Para entradas con query string (Bloqueos) se compara exact match path+search.
                  const isActive = item.url.includes('?')
                    ? pathname + location.search === item.url
                    : item.url.startsWith('/maestros')
                      ? pathname.startsWith('/maestros')
                      : pathname === item.url;
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.title}
                      >
                        <Link to={item.url} onClick={() => setOpenMobile(false)}>
                          <Icon />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>

      <SidebarFooter>
        <div className="px-2 py-2 text-[10px] text-sidebar-foreground/50">
          Portal CAE
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
