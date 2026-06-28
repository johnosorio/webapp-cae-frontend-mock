import { NavLink, Outlet } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@app/providers/AuthProvider/useAuth';

// Brecha 1 RBAC — la pestaña "Estado del sistema" solo se renderiza para
// usuarios con rol cae-admin. Aunque la ruta está protegida por RequireAdmin
// y el backend valida X-CAE-Roles, ocultar la pestaña evita que un PRL
// intente acceder y reciba un redirect (defensa en profundidad UX).
const ROL_ADMIN = 'cae-admin';

export function MaestrosPage() {
  const { user } = useAuth();
  const isAdmin = user?.roles?.includes(ROL_ADMIN) ?? false;

  const tabs = [
    { to: 'tipos-documento', label: 'Tipos de documento' },
    // v3.1: matriz normativa y stubs operativos accesibles a PRL y admin.
    { to: 'matriz-normativa', label: 'Matriz normativa' },
    { to: 'carga-masiva', label: 'Carga masiva' },
    { to: 'escenario', label: 'Escenarios CAE' },
    { to: 'tecnicos', label: 'Técnicos PRL' },
    { to: 'configuracion', label: 'Configuración' },
    { to: 'documentacion', label: 'Documentación' },
    // Tabs admin-only (defensa en profundidad: la ruta también está
    // protegida por RequireAdmin y el backend valida X-CAE-Roles).
    ...(isAdmin
      ? [
          { to: 'tipos-doc-requerido', label: 'Docs requeridos' },
          { to: 'estado', label: 'Estado del sistema' },
          { to: 'logs-db', label: 'Logs BD' },
          { to: 'alertas-scheduler', label: 'Scheduler alertas' },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Maestros</h1>
        <p className="text-sm text-muted-foreground mt-1">Catálogos y configuración del sistema.</p>
      </div>
      <nav className="flex gap-1 border-b border-border">
        {tabs.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors',
                isActive
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
