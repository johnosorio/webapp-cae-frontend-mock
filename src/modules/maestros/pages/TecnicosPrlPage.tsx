import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@app/providers/AuthProvider/useAuth';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import {
  crearTecnicoPrl,
  eliminarTecnicoPrl,
  getTecnicosPrl,
  importarTecnicosCsv,
  type ImportarCsvResultado,
} from '@shared/services/cae';

/**
 * Página de gestión del catálogo de técnicos PRL (BR-20).
 *
 * Soporta tres flujos para roles Admin (cae-admin):
 *  - Alta manual via formulario.
 *  - Importación masiva por CSV (UTF-8, máx 5 000 filas / 2 MB).
 *  - Baja lógica con confirmación.
 *
 * Los roles PRL pueden listar pero no mutar (las mutaciones devuelven 403 desde el BFF).
 * Para evitar borrarse a sí mismo, el botón Eliminar se reemplaza por el texto
 * "usuario actual" en la fila cuyo email coincide con el del usuario autenticado.
 */
export function TecnicosPrlPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const meEmail = user?.email?.toLowerCase() ?? '';

  // Estado formulario alta
  const [altaEmail, setAltaEmail] = useState('');
  const [altaNombre, setAltaNombre] = useState('');

  // Estado dialog CSV
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvResult, setCsvResult] = useState<ImportarCsvResultado | null>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  // Estado confirmación eliminar
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);

  const { data = [], isLoading, isError } = useQuery({
    queryKey: ['tecnicos-prl'],
    queryFn: getTecnicosPrl,
  });

  const altaMutation = useMutation({
    mutationFn: () => crearTecnicoPrl(altaEmail.trim(), altaNombre.trim()),
    onSuccess: () => {
      toast.success('Técnico añadido al catálogo.');
      queryClient.invalidateQueries({ queryKey: ['tecnicos-prl'] });
      setAltaEmail('');
      setAltaNombre('');
    },
    onError: () => toast.error('No se pudo añadir el técnico.'),
  });

  const csvMutation = useMutation({
    mutationFn: (file: File) => importarTecnicosCsv(file),
    onSuccess: (r) => {
      setCsvResult(r);
      queryClient.invalidateQueries({ queryKey: ['tecnicos-prl'] });
      toast.success(
        `CSV importado: ${r.insertados} nuevos, ${r.duplicados} duplicados, ${r.errores} errores.`,
      );
    },
    onError: () => toast.error('Error al procesar el CSV.'),
  });

  const eliminarMutation = useMutation({
    mutationFn: (email: string) => eliminarTecnicoPrl(email),
    onSuccess: () => {
      toast.success('Técnico eliminado del catálogo.');
      queryClient.invalidateQueries({ queryKey: ['tecnicos-prl'] });
      setConfirmEmail(null);
    },
    onError: (err: unknown) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      const msg =
        status === 409
          ? 'El técnico tiene proveedores asignados. Reasigna primero.'
          : 'No se pudo eliminar el técnico.';
      toast.error(msg);
      setConfirmEmail(null);
    },
  });

  const altaValida = altaEmail.includes('@') && altaNombre.trim().length > 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Alta manual */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Alta manual</CardTitle>
          <CardDescription>Añade un técnico PRL por email y nombre.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex flex-col gap-1 flex-1">
              <Label htmlFor="tecnico-email">Email</Label>
              <Input
                id="tecnico-email"
                data-testid="tecnico-form-email"
                type="email"
                placeholder="tecnico@empresa.es"
                value={altaEmail}
                onChange={(e) => setAltaEmail(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1 flex-1">
              <Label htmlFor="tecnico-nombre">Nombre completo</Label>
              <Input
                id="tecnico-nombre"
                data-testid="tecnico-form-nombre"
                placeholder="Juan Pérez"
                value={altaNombre}
                onChange={(e) => setAltaNombre(e.target.value)}
              />
            </div>
            <Button
              data-testid="tecnico-form-submit"
              disabled={!altaValida || altaMutation.isPending}
              onClick={() => altaMutation.mutate()}
            >
              {altaMutation.isPending ? 'Añadiendo…' : 'Añadir'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Importación masiva */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Importación masiva</CardTitle>
          <CardDescription>
            CSV UTF-8 con cabecera <code>email,nombre</code>. Máximo 5 000 filas / 2 MB.
            Si el nombre contiene comas, enciérralo entre comillas dobles.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex gap-3">
            <Button
              variant="outline"
              data-testid="tecnico-csv-open"
              onClick={() => {
                setCsvFile(null);
                setCsvResult(null);
                setCsvOpen(true);
              }}
            >
              Importar CSV
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const csv = 'email,nombre\ntecnico@empresa.es,Juan Pérez\n';
                const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
                const a = document.createElement('a');
                a.href = url;
                a.download = 'plantilla-tecnicos.csv';
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              Descargar plantilla
            </Button>
          </div>
          {csvResult && (
            <Alert>
              <AlertDescription>
                Resultado: <strong>{csvResult.insertados}</strong> nuevos,{' '}
                <strong>{csvResult.duplicados}</strong> duplicados,{' '}
                <strong>{csvResult.errores}</strong> errores de {csvResult.total} filas.
                {csvResult.lineasError.length > 0 && (
                  <ul className="mt-1 text-xs list-disc list-inside">
                    {csvResult.lineasError.slice(0, 5).map((e) => (
                      <li key={e.linea}>
                        Línea {e.linea}: {e.motivo}
                      </li>
                    ))}
                    {csvResult.lineasError.length > 5 && (
                      <li>…y {csvResult.lineasError.length - 5} más.</li>
                    )}
                  </ul>
                )}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Tabla catálogo */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Catálogo de técnicos PRL</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          )}
          {isError && (
            <Alert>
              <AlertDescription>No se pudo cargar el catálogo de técnicos.</AlertDescription>
            </Alert>
          )}
          {!isLoading && !isError && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead className="text-right">Proveedores asignados</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-8">
                      No hay técnicos PRL registrados. Añade el primero con el formulario de arriba.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((t) => {
                    const esActual = t.id?.toLowerCase() === meEmail;
                    return (
                      <TableRow key={t.id} data-testid={`tecnico-row-${t.id}`}>
                        <TableCell className="font-mono text-sm">{t.id}</TableCell>
                        <TableCell>{t.nombre ?? '—'}</TableCell>
                        <TableCell className="text-right">{t.proveedoresAsignados ?? 0}</TableCell>
                        <TableCell className="text-right">
                          {esActual ? (
                            <span className="text-xs text-muted-foreground">usuario actual</span>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              data-testid={`tecnico-row-eliminar-${t.id}`}
                              onClick={() => setConfirmEmail(t.id)}
                            >
                              Eliminar
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Dialog CSV */}
      <Dialog open={csvOpen} onOpenChange={setCsvOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Importar técnicos desde CSV</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <Label htmlFor="csv-input">Seleccionar archivo CSV</Label>
            <input
              ref={csvInputRef}
              id="csv-input"
              data-testid="tecnico-csv-input"
              type="file"
              accept=".csv,text/csv"
              className="text-sm"
              onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
            />
            {csvFile && (
              <p className="text-xs text-muted-foreground">
                {csvFile.name} — {(csvFile.size / 1024).toFixed(1)} KB
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCsvOpen(false)}>
              Cancelar
            </Button>
            <Button
              data-testid="tecnico-csv-submit"
              disabled={!csvFile || csvMutation.isPending}
              onClick={() => {
                if (!csvFile) return;
                csvMutation.mutate(csvFile, {
                  onSettled: () => setCsvOpen(false),
                });
              }}
            >
              {csvMutation.isPending ? 'Importando…' : 'Importar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmación eliminar */}
      <AlertDialog
        open={confirmEmail !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmEmail(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar técnico?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará <strong>{confirmEmail}</strong> del catálogo. Esta acción se puede
              deshacer volviendo a dar de alta al técnico.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => confirmEmail && eliminarMutation.mutate(confirmEmail)}
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
