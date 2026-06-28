import { useQuery } from '@tanstack/react-query';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { getTiposDocumento } from '@shared/services/cae';

export function TiposDocumentoPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['tipos-documento'],
    queryFn: getTiposDocumento,
  });

  return (
    <div className="flex flex-col gap-4">
      {isLoading && (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      )}

      {isError && (
        <Alert>
          <AlertDescription>No se pudieron cargar los tipos de documento.</AlertDescription>
        </Alert>
      )}

      {Array.isArray(data) && (
        <Card className="border-border">
          <CardContent className="p-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tipo documento</TableHead>
                  <TableHead>Caducidad</TableHead>
                  <TableHead>Vigencia</TableHead>
                  <TableHead>Obligatorio CAE</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-8">
                      No hay tipos de documento configurados.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((tipo) => (
                    <TableRow key={tipo.id}>
                      <TableCell>{tipo.nombre}</TableCell>
                      <TableCell>
                        {tipo.modoCaducidad === 'NO_CADUCA'
                          ? 'No caduca'
                          : tipo.modoCaducidad === 'MESES'
                            ? 'Meses'
                            : tipo.modoCaducidad}
                      </TableCell>
                      <TableCell>{tipo.mesesVigencia == null ? '-' : `${tipo.mesesVigencia} meses`}</TableCell>
                      <TableCell>
                        <Badge variant={tipo.obligatorio ? 'default' : 'outline'}>
                          {tipo.obligatorio ? 'Sí' : 'No'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
