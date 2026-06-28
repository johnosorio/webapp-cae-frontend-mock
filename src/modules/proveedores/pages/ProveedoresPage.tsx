import { useMemo } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, ShieldAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SortableHead } from '@/components/ui/sortable-table-head';
import { useSortable } from '@shared/hooks/useSortable';
import { getProveedores } from '@shared/services/cae';

// M-02: Oracle devuelve `NOM_ESTADO` con capitalización inconsistente
// ("Pre Homologar" vs "PRE_HOMOLOGAR"). Mapeamos los valores conocidos a
// una etiqueta uniforme para que la tabla muestre siempre el mismo texto;
// los valores no contemplados se renderizan tal cual llegan (defensivo).
const ESTADO_PORTAL_LABELS: Record<string, string> = {
  Activo: 'Activo',
  ACTIVO: 'Activo',
  'Pre Homologar': 'Pre homologar',
  PRE_HOMOLOGAR: 'Pre homologar',
  Baja: 'Baja',
  BAJA: 'Baja',
};

export function ProveedoresPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const soloBloqueos = searchParams.get('bloqueo') === 'true';
  // El valor del input de búsqueda vive en la URL para que enlaces
  // compartidos / botón Atrás preserven el filtro. Se inicializa desde el
  // search param `q` (vacío si no hay).
  const q = searchParams.get('q') ?? '';

  // Actualiza solo la key `q` preservando el resto de params (en concreto
  // `bloqueo`, que controla el modo "Ver bloqueados"). `replace: true`
  // evita inflar el historial mientras el usuario teclea.
  const setQ = (value: string) => {
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params);
        if (value) {
          next.set('q', value);
        } else {
          next.delete('q');
        }
        return next;
      },
      { replace: true },
    );
  };

  const queryParams = useMemo(() => ({ page: 0, size: 50, q: q.trim() || undefined }), [q]);
  const { data, isLoading, isError } = useQuery({
    queryKey: ['proveedores', queryParams],
    queryFn: () => getProveedores(queryParams),
  });

  const filtered = useMemo(() => {
    if (!data) return data;
    const base = soloBloqueos ? data.filter((p) => p.bloqueoFacturacion) : data;
    // Inyectamos `riesgoOrd` para que el sort por riesgo respete A/B/C y
    // mande los "SIN_RIESGO" al final (el hook ya pone null al final).
    // Inyectamos `estadoPortalOrd` con la etiqueta canónica para que el sort
    // alfabético no varíe según la capitalización que devuelva Oracle.
    return base.map((p) => {
      const riesgoRaw = p.nivelRiesgoDescripcion ?? p.nivelRiesgo ?? null;
      const riesgoOrd =
        riesgoRaw && riesgoRaw.toUpperCase().replace(/_/g, '') !== 'SINRIESGO'
          ? riesgoRaw.toUpperCase()
          : null;
      const estadoPortalOrd = p.estadoPortal
        ? (ESTADO_PORTAL_LABELS[p.estadoPortal] ?? p.estadoPortal)
        : null;
      const ratioDocOrd =
        p.aplicaCae === 'Y'
          ? (p.documentacionCaeTotal ?? 0) > 0
            ? (p.documentacionCaeEntregados ?? 0) / (p.documentacionCaeTotal ?? 1)
            : -1
          : null;
      return { ...p, riesgoOrd, estadoPortalOrd, ratioDocOrd };
    });
  }, [data, soloBloqueos]);

  // Sort por defecto: docs pendientes descendente — los más urgentes arriba.
  const { sorted, sort, toggle } = useSortable<
    NonNullable<typeof filtered>[number],
    | 'razonSocial'
    | 'cif'
    | 'estadoPortalOrd'
    | 'riesgoOrd'
    | 'situacionCae'
    | 'documentosPendientes'
    | 'ratioDocOrd'
  >(filtered ?? undefined, { key: 'documentosPendientes', dir: 'desc' });

  // Genera un CSV cliente con los proveedores actualmente listados (respeta
  // el filtro `q` y el modo "Ver bloqueados"). Se mantiene como descarga
  // sin librerías externas: Blob + URL.createObjectURL + <a download>. El
  // separador es coma (RFC 4180); cada celda se envuelve en comillas dobles
  // y las dobles internas se escapan duplicándolas.
  const exportarCsv = () => {
    if (!sorted || sorted.length === 0) return;
    const cabecera = [
      'razonSocial',
      'cif',
      'email',
      'estadoPortal',
      'nivelRiesgo',
      'situacionCae',
      'documentosPendientes',
      'bloqueoFacturacion',
      'tecnicoPrl',
      'fechaAlta',
      'aplicaCae',
      'docCaeEntregados',
      'docCaeTotal',
    ];
    const escapar = (valor: string | number | null | undefined) => {
      const texto = valor == null ? '' : String(valor);
      // Duplicamos las comillas internas (escapado RFC 4180) y envolvemos.
      return `"${texto.replace(/"/g, '""')}"`;
    };
    const filas = sorted.map((p) => [
      p.razonSocial ?? '',
      p.cif ?? '',
      p.email ?? '',
      p.estadoPortal ?? '',
      p.nivelRiesgoDescripcion ?? p.nivelRiesgo ?? '',
      p.situacionCae ?? '',
      p.documentosPendientes,
      p.bloqueoFacturacion ? 'Sí' : 'No',
      p.tecnicoPrl?.nombre ?? '—',
      p.fechaAlta ?? '',
      p.aplicaCae ?? '',
      p.documentacionCaeEntregados ?? '',
      p.documentacionCaeTotal ?? '',
    ]);
    const csv = [cabecera, ...filas]
      .map((cols) => cols.map(escapar).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `proveedores-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">
          {soloBloqueos ? 'Proveedores bloqueados' : 'Proveedores'}
        </h1>
        <div className="flex items-center gap-2">
          {sorted && sorted.length > 0 && (
            <Button variant="outline" size="sm" onClick={exportarCsv}>
              <Download className="size-4 mr-1.5" />
              Exportar CSV
            </Button>
          )}
          <Button
            variant={soloBloqueos ? 'destructive' : 'outline'}
            size="sm"
            onClick={() =>
              // Preservamos el resto de params (en concreto `q`) al alternar
              // el modo "Ver bloqueados"; solo tocamos la key `bloqueo`.
              setSearchParams((params) => {
                const next = new URLSearchParams(params);
                if (soloBloqueos) {
                  next.delete('bloqueo');
                } else {
                  next.set('bloqueo', 'true');
                }
                return next;
              })
            }
          >
            <ShieldAlert className="size-4 mr-1.5" />
            {soloBloqueos ? 'Ver todos' : 'Ver bloqueados'}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 max-w-sm">
        <Label htmlFor="buscar-proveedor">Buscar por razón social o CIF</Label>
        <Input
          id="buscar-proveedor"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Razón social o CIF..."
        />
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertDescription>No se pudo cargar la lista de proveedores.</AlertDescription>
        </Alert>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <SortableHead
              sortKey="razonSocial"
              currentKey={sort.key}
              currentDir={sort.dir}
              onSort={(k) => toggle(k as 'razonSocial')}
            >
              Proveedor
            </SortableHead>
            <SortableHead
              sortKey="cif"
              currentKey={sort.key}
              currentDir={sort.dir}
              onSort={(k) => toggle(k as 'cif')}
            >
              CIF
            </SortableHead>
            <SortableHead
              sortKey="estadoPortalOrd"
              currentKey={sort.key}
              currentDir={sort.dir}
              onSort={(k) => toggle(k as 'estadoPortalOrd')}
            >
              Estado
            </SortableHead>
            <SortableHead
              sortKey="riesgoOrd"
              currentKey={sort.key}
              currentDir={sort.dir}
              onSort={(k) => toggle(k as 'riesgoOrd')}
            >
              Riesgo
            </SortableHead>
            <SortableHead
              sortKey="situacionCae"
              currentKey={sort.key}
              currentDir={sort.dir}
              onSort={(k) => toggle(k as 'situacionCae')}
            >
              Situación CAE
            </SortableHead>
            <SortableHead
              sortKey="documentosPendientes"
              currentKey={sort.key}
              currentDir={sort.dir}
              onSort={(k) => toggle(k as 'documentosPendientes')}
              className="text-right"
            >
              Docs pendientes
            </SortableHead>
            <SortableHead
              sortKey="ratioDocOrd"
              currentKey={sort.key}
              currentDir={sort.dir}
              onSort={(k) => toggle(k as 'ratioDocOrd')}
              className="text-right"
            >
              Doc. CAE
            </SortableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={8}>
                  <Skeleton className="h-8 w-full" />
                </TableCell>
              </TableRow>
            ))
          ) : !sorted || sorted.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-8">
                {soloBloqueos
                  ? 'No hay proveedores bloqueados actualmente.'
                  : 'No hay proveedores que coincidan con la búsqueda.'}
              </TableCell>
            </TableRow>
          ) : (
            sorted.map((proveedor) => {
              // C-03: el código Oracle "SIN_RIESGO" se traduce a guion para
              // que el técnico vea ausencia de riesgo en lugar del literal
              // técnico; cualquier valor distinto se muestra tal cual.
              const riesgoRaw =
                proveedor.nivelRiesgoDescripcion ?? proveedor.nivelRiesgo ?? null;
              const riesgoNormalizado =
                riesgoRaw && riesgoRaw.toUpperCase().replace(/_/g, '') !== 'SINRIESGO' ? riesgoRaw : null;
              // A-03: A/B/C tienen un color semántico fijo (rojo/ámbar/verde)
              // para que el estado de riesgo sea legible de un vistazo. Para
              // valores fuera de A/B/C dejamos el texto neutro y, si no hay
              // riesgo asignado, mostramos "—".
              const riesgoUpper = riesgoNormalizado?.toUpperCase();
              const riesgoClassName =
                riesgoUpper === 'A'
                  ? 'font-bold text-destructive'
                  : riesgoUpper === 'B'
                    ? 'font-bold text-amber-600'
                    : riesgoUpper === 'C'
                      ? 'font-bold text-green-600'
                      : 'text-muted-foreground';
              // M-02: tabla de aliases para presentar `estadoPortal` con la
              // capitalización canónica (Oracle puede devolver variantes).
              const estadoPortalRaw = proveedor.estadoPortal;
              const estadoPortalLabel = estadoPortalRaw
                ? (ESTADO_PORTAL_LABELS[estadoPortalRaw] ?? estadoPortalRaw)
                : '-';
              return (
              <TableRow key={proveedor.id}>
                <TableCell>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-semibold">
                      {proveedor.razonSocial ?? `Proveedor ${proveedor.id}`}
                    </span>
                  </div>
                </TableCell>
                <TableCell>{proveedor.cif ?? '-'}</TableCell>
                <TableCell>{estadoPortalLabel}</TableCell>
                <TableCell>
                  <span className={riesgoClassName}>
                    {riesgoNormalizado ?? '—'}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant={proveedor.bloqueoFacturacion ? 'destructive' : 'outline'}>
                    {proveedor.situacionCae ?? 'Sin situación'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">{proveedor.documentosPendientes}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {proveedor.aplicaCae === 'Y'
                    ? `${proveedor.documentacionCaeEntregados ?? 0} / ${proveedor.documentacionCaeTotal ?? 0}`
                    : '—'}
                </TableCell>
                <TableCell className="text-right">
                  <Button asChild size="sm" variant="outline">
                    <RouterLink to={`/proveedores/${proveedor.id}`}>Ver ficha</RouterLink>
                  </Button>
                </TableCell>
              </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
