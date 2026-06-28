/**
 * MatrizNormativaPage — matriz normativa tipo-documento × nivel de riesgo (v3.1).
 * Ruta: /maestros/matriz-normativa
 *
 * Tabla con los tipos de documento como filas y los niveles de riesgo (A/B/C/D)
 * como columnas. Cada celda muestra el requerimiento: OB (obligatorio, azul),
 * OP (opcional, amarillo), NA (no aplica, gris) o vacío. Filtro por sujeto.
 */
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { http } from '@shared/services/mock';
import { getTiposDocumento } from '@modules/documentos/services/documentosApi';

const NIVELES = ['A', 'B', 'C', 'D'] as const;

// Sujetos para el filtro. El valor coincide con `sujetoTipo` de la matriz.
const SUJETOS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'proveedor', label: 'Proveedor' },
  { value: 'trabajador', label: 'Trabajador' },
  { value: 'vehiculo', label: 'Vehículo' },
  { value: 'autonomo', label: 'Autónomo' },
];

interface MatrizEntry {
  tipoDocumentoId: number;
  nivelRiesgo: string;
  sujetoTipo: string;
  requerimiento: 'OB' | 'OP' | 'NA';
}

// Estilo del badge según el requerimiento de la celda.
const REQUERIMIENTO_BADGE: Record<string, { label: string; className: string }> = {
  OB: { label: 'OB', className: 'bg-blue-100 text-blue-800' },
  OP: { label: 'OP', className: 'bg-yellow-100 text-yellow-800' },
  NA: { label: 'NA', className: 'bg-muted text-muted-foreground' },
};

export function MatrizNormativaPage() {
  const [sujeto, setSujeto] = useState('');
  const [soloObligatorios, setSoloObligatorios] = useState(false);

  const tiposQuery = useQuery({
    queryKey: ['tipos-documento'],
    queryFn: getTiposDocumento,
  });

  const matrizQuery = useQuery({
    queryKey: ['matriz-normativa'],
    queryFn: async () => {
      const res = await http.get<MatrizEntry[]>('/bff/api/admin/matriz-normativa');
      return res.data;
    },
  });

  // Índice (tipoDocumentoId|nivel) → requerimiento, para lookup O(1) por celda.
  const indexed = useMemo(() => {
    const map = new Map<string, MatrizEntry>();
    for (const entry of matrizQuery.data ?? []) {
      map.set(`${entry.tipoDocumentoId}|${entry.nivelRiesgo}`, entry);
    }
    return map;
  }, [matrizQuery.data]);

  // Tipos visibles: solo los que tienen al menos una entrada en la matriz para
  // el sujeto filtrado (o todos si no hay filtro).
  const tiposVisibles = useMemo(() => {
    const tipos = tiposQuery.data ?? [];
    const matriz = matrizQuery.data ?? [];
    return tipos.filter((t) =>
      matriz.some(
        (m) => m.tipoDocumentoId === t.id && (!sujeto || m.sujetoTipo === sujeto),
      ),
    );
  }, [tiposQuery.data, matrizQuery.data, sujeto]);

  const isLoading = tiposQuery.isLoading || matrizQuery.isLoading;
  const isError = tiposQuery.isError || matrizQuery.isError;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Matriz normativa</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Documentos requeridos por tipo de sujeto y escenario CAE.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Leyenda: <span className="font-medium text-blue-700">OB</span> = Obligatorio ·{' '}
            <span className="font-medium text-yellow-700">OP</span> = Opcional ·{' '}
            <span className="font-medium">NA</span> = No aplica
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => toast.info('Exportar a CSV (mock)')}>
          Exportar a CSV
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="w-[220px]">
        <Label htmlFor="filtro-sujeto">Sujeto</Label>
        <Select
          value={sujeto || '__all__'}
          onValueChange={(v) => setSujeto(v === '__all__' ? '' : v)}
        >
          <SelectTrigger id="filtro-sujeto" className="mt-1.5 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Todos</SelectItem>
            {SUJETOS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        </div>
        <div className="flex items-center gap-2 pb-1">
          <Switch
            id="solo-obligatorios"
            checked={soloObligatorios}
            onCheckedChange={setSoloObligatorios}
          />
          <Label htmlFor="solo-obligatorios" className="cursor-pointer">Solo obligatorios</Label>
        </div>
      </div>

      {!isLoading && !isError && (
        <p className="text-sm text-muted-foreground">
          {tiposVisibles.length} tipos de documento
        </p>
      )}

      {isLoading && (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      )}

      {isError && (
        <Alert variant="destructive">
          <AlertDescription>No se pudo cargar la matriz normativa.</AlertDescription>
        </Alert>
      )}

      {!isLoading && !isError && (
        <Card className="border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo de documento</TableHead>
                {NIVELES.map((n) => (
                  <TableHead key={n} className="text-center">
                    Riesgo {n}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {tiposVisibles.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={NIVELES.length + 1}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    No hay tipos de documento para el sujeto seleccionado.
                  </TableCell>
                </TableRow>
              ) : (
                tiposVisibles.map((tipo) => (
                  <TableRow key={tipo.id}>
                    <TableCell className="font-medium">{tipo.nombre}</TableCell>
                    {NIVELES.map((nivel) => {
                      const entry = indexed.get(`${tipo.id}|${nivel}`);
                      const badge = entry
                        ? REQUERIMIENTO_BADGE[entry.requerimiento]
                        : undefined;
                      return (
                        <TableCell key={nivel} className="text-center">
                          {badge ? (
                            <Badge variant="outline" className={badge.className}>
                              {badge.label}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
