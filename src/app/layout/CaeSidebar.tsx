import {
  BellRing,
  BookOpen,
  Building2,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Settings2,
  SlidersHorizontal,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@app/providers/AuthProvider/useAuth';
import { PATHS } from '@app/routes/paths';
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
  { title: 'Centro de Documentación', url: '/documentacion', icon: FolderOpen, roles: ['PRL', 'ADMIN'] },
  { title: 'Proveedores', url: '/proveedores', icon: Building2, roles: ['PRL', 'ADMIN'] },
  { title: 'Documentos', url: '/documentos', icon: FileText, roles: ['PRL', 'ADMIN'] },
  // "Alertas" navega al mismo destino que "Ver Caducados" del Centro de
  // Documentación (GestorDocumentosPage filtrado por estado CADUCADO). El
  // módulo /alertas sigue registrado como ruta pero ya no se enlaza aquí.
  { title: 'Alertas', url: `${PATHS.GESTOR_DOCUMENTOS}?estado=CADUCADO`, icon: BellRing, roles: ['PRL', 'ADMIN'] },
  // Documentación de usuario final — solo equipo PRL. Guías y ayuda de uso,
  // diferenciada de la "Documentación Técnica" que vive en la Configuración admin.
  { title: 'Documentación de Usuario', url: PATHS.DOCUMENTACION_USUARIO, icon: BookOpen, roles: ['PRL'] },
];

// La sección Administración del sidebar tiene dos entradas:
//  - "Maestros" → catálogos y datos maestros. Su navegación interna (tipos de
//    documento, matriz normativa, escenarios, niveles de riesgo, dimensiones)
//    ocurre a través del tab-nav horizontal del propio MaestrosPage; por eso
//    apunta a la primera pestaña (/maestros/tipos-documento) y no se desglosan
//    aquí sus sub-secciones (evitaba duplicación visual al entrar a /maestros/*).
//  - "Configuración" → vista independiente de parámetros del sistema y
//    documentación técnica (AdminConfiguracionPage), fuera de /maestros.
const NAV_ADMIN: NavItem[] = [
  { title: 'Maestros', url: PATHS.MAESTROS_TIPOS_DOCUMENTO, icon: Settings2, roles: ['ADMIN'] },
  { title: 'Configuración', url: PATHS.ADMIN_CONFIGURACION, icon: SlidersHorizontal, roles: ['ADMIN'] },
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
              {(() => {
                // Regla genérica: un ítem con query string (p.ej. Alertas
                // ?estado=CADUCADO) comparte ruta base con un ítem de solo-path
                // (Documentos). Cuando la
                // URL actual hace match exacto con un ítem que lleva query, ese
                // match tiene prioridad: el ítem de solo-path NO debe marcarse
                // activo. Así evitamos activar dos entradas a la vez sin depender
                // de ningún literal de query param concreto.
                const currentFull = pathname + location.search;
                const exactQueryMatch = filteredPrincipal.some(
                  (i) => i.url.includes('?') && i.url === currentFull,
                );
                return filteredPrincipal.map((item) => {
                const Icon = item.icon;
                const isActive = item.url.includes('?')
                  ? item.url === currentFull
                  : pathname === item.url && !exactQueryMatch;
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
                });
              })()}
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
                  // "Maestros" apunta a /maestros/tipos-documento pero debe
                  // permanecer activa mientras el usuario navega entre sus tabs
                  // internos (/maestros/matriz-normativa, /maestros/escenario…):
                  // por eso los items bajo /maestros usan startsWith. "Configuración"
                  // apunta a /administracion/configuracion y usa match exacto.
                  // Para eventuales entradas con query string se compara exact match path+search.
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
