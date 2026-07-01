import { NavLink, Outlet } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function MaestrosPage() {
  const tabs = [
    { to: 'tipos-documento', label: 'Tipos de documento' },
    // v3.1: matriz normativa y stubs operativos accesibles a PRL y admin.
    { to: 'matriz-normativa', label: 'Matriz normativa' },
    { to: 'escenario', label: 'Escenarios CAE' },
    { to: 'niveles-riesgo', label: 'Niveles de riesgo' },
    { to: 'dimensiones', label: 'Dimensiones' },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Configuración Documental</h1>
        <p className="text-sm text-muted-foreground mt-1">Catálogos, parámetros y datos maestros del sistema.</p>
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
