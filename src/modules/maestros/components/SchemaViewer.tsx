/**
 * SchemaViewer — vista en vivo del esquema Oracle CAE_OWN.
 *
 * Layout de dos paneles:
 *   - Izquierdo (1/4): lista de tablas con badge de número de columnas
 *     y `rowCount` aproximado. Filtrable por nombre.
 *   - Derecho (3/4): detalle de la tabla seleccionada — columnas
 *     (nombre/tipo/nullable/PK/FK/default) e índices.
 *
 * Datos provistos por `getAdminSchema()` (BFF → core-api → diccionario Oracle).
 *
 * Estados manejados:
 *   - loading (skeleton)
 *   - error (alerta + mensaje)
 *   - empty (no hay tablas tb_cae_*)
 *   - data (selección por defecto: primera tabla)
 */
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Database, KeyRound, Link2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import {
  getAdminSchema,
  type ColumnInfo,
  type IndexInfo,
  type TableInfo,
} from '@shared/services/cae';

/**
 * Formatea valores potencialmente largos (defaults SQL, expresiones)
 * en celdas compactas con tooltip nativo.
 */
function ellipsize(value: string | null, max = 40): string {
  if (value == null) return '—';
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

/**
 * Cabecera del panel derecho con conteo total + timestamp del snapshot.
 */
function SchemaHeader({ tableCount, queriedAt }: { tableCount: number; queriedAt: string }) {
  const formatted = useMemo(() => {
    try {
      const d = new Date(queriedAt);
      if (Number.isNaN(d.getTime())) return queriedAt;
      return d.toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'medium' });
    } catch {
      return queriedAt;
    }
  }, [queriedAt]);

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <Database className="h-3.5 w-3.5" />
      <span>
        <strong className="text-foreground">{tableCount}</strong> tabla(s) CAE
      </span>
      <span>·</span>
      <span>Snapshot: {formatted}</span>
    </div>
  );
}

/**
 * Bloque de columnas de una tabla. Muestra PK/FK/nullable como iconos
 * para mantener la densidad visual alta sin sobrecargar texto.
 */
function ColumnsTable({ columns }: { columns: ColumnInfo[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[28%]">Columna</TableHead>
          <TableHead className="w-[20%]">Tipo</TableHead>
          <TableHead className="w-[10%] text-center">Null</TableHead>
          <TableHead className="w-[10%] text-center">PK</TableHead>
          <TableHead className="w-[16%]">FK</TableHead>
          <TableHead className="w-[16%]">Default</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {columns.map((col) => (
          <TableRow key={col.name}>
            <TableCell className="font-mono text-xs">{col.name}</TableCell>
            <TableCell className="font-mono text-xs text-muted-foreground">
              {col.type}
            </TableCell>
            <TableCell className="text-center text-xs">
              {col.nullable ? (
                <span className="text-muted-foreground">YES</span>
              ) : (
                <span className="font-semibold text-foreground">NO</span>
              )}
            </TableCell>
            <TableCell className="text-center">
              {col.isPk ? (
                <KeyRound className="mx-auto h-3.5 w-3.5 text-primary" aria-label="Primary key" />
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </TableCell>
            <TableCell className="font-mono text-xs">
              {col.fkRef ? (
                <span className="inline-flex items-center gap-1">
                  <Link2 className="h-3 w-3 text-primary" aria-label="Foreign key" />
                  <span title={col.fkRef}>{ellipsize(col.fkRef, 24)}</span>
                </span>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </TableCell>
            <TableCell
              className="font-mono text-xs text-muted-foreground"
              title={col.defaultValue ?? undefined}
            >
              {ellipsize(col.defaultValue, 24)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * Bloque de índices de una tabla. Soporta índices compuestos (varias columnas).
 */
function IndexesTable({ indexes }: { indexes: IndexInfo[] }) {
  if (indexes.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">Esta tabla no expone índices propios.</p>
    );
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[40%]">Nombre</TableHead>
          <TableHead className="w-[45%]">Columnas</TableHead>
          <TableHead className="w-[15%] text-center">Único</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {indexes.map((idx) => (
          <TableRow key={idx.name}>
            <TableCell className="font-mono text-xs">{idx.name}</TableCell>
            <TableCell className="font-mono text-xs text-muted-foreground">
              {idx.columns.join(', ')}
            </TableCell>
            <TableCell className="text-center text-xs">
              {idx.unique ? (
                <Badge variant="secondary" className="text-[10px]">
                  UNIQUE
                </Badge>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * Componente principal — coordina query + filtro + selección.
 */
export function SchemaViewer() {
  const [filter, setFilter] = useState('');
  const [selectedName, setSelectedName] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-schema'],
    queryFn: getAdminSchema,
    // Schema cambia muy raras veces (sólo con migraciones Flyway). 5 min de
    // staleTime evita re-fetch en cada render del tab.
    staleTime: 5 * 60 * 1000,
  });

  // Filtrado client-side por nombre — el dataset (~10 tablas) es pequeño,
  // no merece pena paginarlo en servidor.
  const filteredTables = useMemo(() => {
    if (!data?.tables) return [] as TableInfo[];
    const q = filter.trim().toLowerCase();
    if (q === '') return data.tables;
    return data.tables.filter((t) => t.name.toLowerCase().includes(q));
  }, [data, filter]);

  // Selección efectiva: respeta el click del usuario; si la selección actual
  // ya no está en el filtro, cae en la primera coincidencia.
  const selectedTable = useMemo(() => {
    if (filteredTables.length === 0) return null;
    const match = selectedName
      ? filteredTables.find((t) => t.name === selectedName)
      : null;
    return match ?? filteredTables[0];
  }, [filteredTables, selectedName]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-64" />
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-3 flex flex-col gap-2">
            {Array.from({ length: 6 }).map((_, k) => (
              <Skeleton key={k} className="h-9 w-full" />
            ))}
          </div>
          <div className="col-span-9">
            <Skeleton className="h-[400px] w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          No se pudo cargar el esquema CAE.
          {error instanceof Error && error.message ? (
            <span className="ml-1 font-mono text-xs">({error.message})</span>
          ) : null}
        </AlertDescription>
      </Alert>
    );
  }

  if (!data || data.tables.length === 0) {
    return (
      <Alert>
        <AlertDescription>
          No se han encontrado tablas <code className="font-mono">tb_cae_*</code> en el
          esquema. Verifica que las migraciones Flyway se hayan ejecutado correctamente.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <SchemaHeader tableCount={data.tables.length} queriedAt={data.queriedAt} />

      <div className="grid grid-cols-12 gap-4">
        {/* Panel izquierdo — lista de tablas */}
        <div className="col-span-12 md:col-span-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Tablas CAE</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 pb-3">
              <Input
                placeholder="Filtrar…"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="h-8 text-xs"
                data-testid="schema-filter"
              />
              <ScrollArea className="h-[480px] pr-2">
                <ul className="flex flex-col gap-1">
                  {filteredTables.map((t) => {
                    const isActive = selectedTable?.name === t.name;
                    return (
                      <li key={t.name}>
                        <button
                          type="button"
                          onClick={() => setSelectedName(t.name)}
                          data-testid={`schema-table-${t.name}`}
                          className={cn(
                            'flex w-full flex-col gap-0.5 rounded-md px-2 py-1.5 text-left text-xs transition-colors',
                            isActive
                              ? 'bg-primary text-primary-foreground'
                              : 'hover:bg-muted',
                          )}
                        >
                          <span className="font-mono font-medium">{t.name}</span>
                          <span
                            className={cn(
                              'flex items-center gap-2 text-[10px]',
                              isActive
                                ? 'text-primary-foreground/80'
                                : 'text-muted-foreground',
                            )}
                          >
                            <span>{t.columns.length} cols</span>
                            <span>·</span>
                            <span>{t.rowCount} filas</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                  {filteredTables.length === 0 && (
                    <li className="px-2 py-3 text-center text-xs text-muted-foreground">
                      Sin coincidencias
                    </li>
                  )}
                </ul>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Panel derecho — detalle */}
        <div className="col-span-12 md:col-span-9">
          {selectedTable ? (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="font-mono text-base">
                    {selectedTable.name}
                  </CardTitle>
                  <Badge variant="outline" className="text-xs">
                    {selectedTable.rowCount.toLocaleString('es-ES')} filas
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-6">
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Columnas
                  </h3>
                  <ColumnsTable columns={selectedTable.columns} />
                </div>
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Índices
                  </h3>
                  <IndexesTable indexes={selectedTable.indexes} />
                </div>
              </CardContent>
            </Card>
          ) : (
            <Alert>
              <AlertDescription>Selecciona una tabla en el panel izquierdo.</AlertDescription>
            </Alert>
          )}
        </div>
      </div>
    </div>
  );
}
