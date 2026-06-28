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
import { getTrabajadores } from '@shared/services/cae';

interface TrabajadoresTabProps {
  proveedorId: string | number;
}

export function TrabajadoresTab({ proveedorId }: TrabajadoresTabProps) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['proveedor-trabajadores', proveedorId],
    queryFn: () => getTrabajadores(proveedorId),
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
        <AlertDescription>No se pudieron cargar los trabajadores.</AlertDescription>
      </Alert>
    );
  }

  const trabajadores = data ?? [];

  return (
    <Card className="border-border">
      <CardContent className="p-0">
        {trabajadores.length === 0 ? (
          <p className="text-sm text-muted-foreground p-4">Sin trabajadores registrados.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>DNI</TableHead>
                <TableHead>Tipo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trabajadores.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">
                    {[t.nombre, t.primerApellido, t.segundoApellido]
                      .filter(Boolean)
                      .join(' ')}
                  </TableCell>
                  <TableCell>{t.dni || '-'}</TableCell>
                  <TableCell>{t.tipoTrabajadorNombre ?? '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
