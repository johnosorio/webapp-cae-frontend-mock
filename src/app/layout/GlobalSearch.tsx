/**
 * GlobalSearch — buscador global configurable por tipo de entidad.
 *
 * Recibe `resultados` como prop para que sea usable en Storybook y en mocks
 * sin depender de una API real. En producción el caller lo conecta a un
 * useQuery / debounce que llame a GET /bff/search.
 *
 * `tiposBusqueda` controla qué categorías se buscan (y por tanto qué filtro
 * se muestra en el placeholder). Permite reutilizar el componente en otras
 * vistas con alcance distinto (ej. sólo proveedores en /proveedores).
 */
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Building2, FileText, User, Wrench, FolderOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

export type EntidadTipo = 'proveedor' | 'documento' | 'contrato' | 'trabajador' | 'maquinaria';

export interface SearchResult {
  id: string;
  tipo: EntidadTipo;
  nombre: string;
  detalle?: string;
  href: string;
}

interface GlobalSearchProps {
  /** Tipos de entidad que se buscan. Por defecto los 4. */
  tiposBusqueda?: EntidadTipo[];
  placeholder?: string;
  /** Lista de resultados. El caller la actualiza al escribir (debounce + API). */
  resultados?: SearchResult[];
  /** Callback cuando el usuario escribe (para conectar a la API). */
  onBuscar?: (query: string) => void;
  /** Callback cuando el usuario selecciona un resultado. */
  onSeleccionar?: (result: SearchResult) => void;
  className?: string;
}

const TIPO_META: Record<EntidadTipo, { label: string; Icon: typeof Building2 }> = {
  proveedor:   { label: 'Proveedor',   Icon: Building2  },
  documento:   { label: 'Documento',   Icon: FolderOpen },
  contrato:    { label: 'Contrato',    Icon: FileText   },
  trabajador:  { label: 'Trabajador',  Icon: User       },
  maquinaria:  { label: 'Maquinaria',  Icon: Wrench     },
};

function placeholderFromTipos(tipos: EntidadTipo[]): string {
  if (tipos.length === 0) return 'Buscar…';
  if (tipos.length === 1) return `Buscar ${TIPO_META[tipos[0]].label.toLowerCase()}…`;
  const labels = tipos.map((t) => TIPO_META[t].label.toLowerCase());
  return `Buscar ${labels.slice(0, -1).join(', ')} o ${labels.at(-1)}…`;
}

export function GlobalSearch({
  tiposBusqueda = ['proveedor', 'documento', 'contrato', 'trabajador', 'maquinaria'],
  placeholder,
  resultados = [],
  onBuscar,
  onSeleccionar,
  className,
}: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const ph = placeholder ?? placeholderFromTipos(tiposBusqueda);

  // Cierra el dropdown al hacer clic fuera
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setQuery(q);
    onBuscar?.(q);
    setOpen(q.trim().length > 0);
  }

  function handleSelect(result: SearchResult) {
    if (onSeleccionar) {
      onSeleccionar(result);
    } else {
      navigate(result.href);
    }
    setQuery('');
    setOpen(false);
    inputRef.current?.blur();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      setOpen(false);
      setQuery('');
    }
  }

  // Agrupa resultados por tipo para mostrarlos con cabecera de categoría
  const grupos = tiposBusqueda
    .map((tipo) => ({
      tipo,
      items: resultados.filter((r) => r.tipo === tipo),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Input */}
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={query}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => query.trim().length > 0 && setOpen(true)}
          placeholder={ph}
          className={cn(
            'h-9 w-full rounded-full border border-input bg-muted/50 pl-9 pr-4',
            'text-sm placeholder:text-muted-foreground',
            'focus:outline-none focus:ring-2 focus:ring-ring focus:bg-background',
            'transition-colors',
          )}
        />
      </div>

      {/* Dropdown */}
      {open && (
        <div
          role="listbox"
          className={cn(
            'absolute left-0 top-11 z-50 w-full min-w-72 rounded-lg border bg-popover shadow-lg',
            'max-h-72 overflow-y-auto',
          )}
        >
          {grupos.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">Sin resultados para "{query}"</p>
          ) : (
            grupos.map(({ tipo, items }) => {
              const { label, Icon } = TIPO_META[tipo];
              return (
                <div key={tipo}>
                  <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    {label}
                  </p>
                  {items.map((result) => (
                    <button
                      key={result.id}
                      role="option"
                      type="button"
                      aria-selected={false}
                      onClick={() => handleSelect(result)}
                      className={cn(
                        'flex w-full items-center gap-3 px-3 py-2 text-left text-sm',
                        'hover:bg-accent hover:text-accent-foreground transition-colors',
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{result.nombre}</span>
                        {result.detalle && (
                          <span className="block truncate text-xs text-muted-foreground">
                            {result.detalle}
                          </span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
