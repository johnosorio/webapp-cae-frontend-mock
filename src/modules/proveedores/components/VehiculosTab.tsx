import { useQuery } from '@tanstack/react-query';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getVehiculos } from '@shared/services/cae';

interface VehiculosTabProps {
  proveedorId: string | number;
}

export function VehiculosTab({ proveedorId }: VehiculosTabProps) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['proveedor-vehiculos', proveedorId],
    queryFn: () => getVehiculos(proveedorId),
    enabled: Boolean(proveedorId),
  });

  if (isLoading) {
    return (
      <Card className="border-border">
        <CardContent className="p-4 space-y-2">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-8 w-full" />)}
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertDescription>No se pudieron cargar los vehículos.</AlertDescription>
      </Alert>
    );
  }

  const vehiculos = data ?? [];

  return (
    <Card className="border-border">
      <CardContent className="p-0">
        {vehiculos.length === 0 ? (
          <p className="text-sm text-muted-foreground p-4">Sin vehículos registrados.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Matrícula</TableHead>
                <TableHead>Modelo</TableHead>
                <TableHead>Marca</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vehiculos.map((v) => (
                <TableRow key={v.id}>
                  <TableCell className="font-medium">{v.matricula ?? '-'}</TableCell>
                  <TableCell>{v.modelo ?? '-'}</TableCell>
                  <TableCell>{v.marcaNombre ?? '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
