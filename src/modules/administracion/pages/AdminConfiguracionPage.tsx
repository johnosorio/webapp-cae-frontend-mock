import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';

/**
 * Configuración de administrador (solo cae-admin — ver RequireAdmin en el router).
 *
 * Vista independiente de "Maestros": mientras Maestros agrupa catálogos y datos
 * maestros del negocio, esta pantalla concentra los parámetros técnicos del
 * sistema y la documentación técnica orientada a administradores.
 *
 * Ambos tabs son stubs "Próximamente" a la espera de definir su contenido real
 * cuando se conecte el BFF.
 */
export function AdminConfiguracionPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Configuración del Sistema</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Parámetros técnicos y documentación de administración del Portal CAE.
        </p>
      </div>

      <Tabs defaultValue="parametros" className="w-full">
        <TabsList>
          <TabsTrigger value="parametros">Parámetros del Sistema</TabsTrigger>
          <TabsTrigger value="documentacion-tecnica">Documentación Técnica</TabsTrigger>
        </TabsList>

        <TabsContent value="parametros" className="mt-4">
          <div className="py-8 text-center text-sm text-muted-foreground">
            Próximamente — configuración de parámetros del sistema.
          </div>
        </TabsContent>

        <TabsContent value="documentacion-tecnica" className="mt-4">
          <div className="py-8 text-center text-sm text-muted-foreground">
            Próximamente — documentación técnica del sistema para administradores.
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
