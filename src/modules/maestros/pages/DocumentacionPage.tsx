/**
 * DocumentacionPage — vista de documentación del Portal CAE.
 *
 * Estructura de capítulos:
 *   - Funcionales (PRL + Admin): guía de uso, glosario, FAQ, novedades,
 *     roles y permisos. Disponibles para cualquier rol operativo.
 *   - Técnicos (solo Admin): arquitectura, integraciones, reglas de
 *     negocio, flujo de datos, diagramas y schema BD. Contienen detalles
 *     internos no destinados a PRL.
 *
 * El control de acceso real vive en core-api (`AdminDocsController`).
 * Aquí filtramos los tabs por rol como defensa en profundidad UX:
 * un PRL no debe ver tabs que el backend rechazará con 403.
 *
 * Patrón: TanStack Query con staleTime amplio porque ni la documentación
 * (recursos del classpath) ni el esquema (Flyway) cambian en runtime.
 */
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, BookOpen, Database } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MarkdownView } from '@modules/maestros/components/MarkdownView';
import { SchemaViewer } from '@modules/maestros/components/SchemaViewer';
import { getDocChapter } from '@shared/services/cae';
import { useAuth } from '@app/providers/AuthProvider/useAuth';

// ---------------------------------------------------------------------------
// Catálogo de tabs — orden de aparición en la UI.
// El `id` se usa como key TanStack Query y como path param hacia core-api.
// `adminOnly` = true → solo se renderiza para usuarios con rol cae-admin.
// ---------------------------------------------------------------------------

interface DocTab {
  id: string;
  label: string;
  /**
   * Si true, el tab solo se muestra a usuarios con rol cae-admin.
   * Capítulos funcionales (false) son accesibles para PRL y Admin;
   * capítulos técnicos (true) están restringidos por backend a admin.
   */
  adminOnly: boolean;
}

/** Identificador del tab que muestra el SchemaViewer (no es un chapter). */
const SCHEMA_TAB_ID = 'schema';

/** Rol BFF que habilita los tabs admin-only. */
const ROL_ADMIN = 'cae-admin';

const DOC_TABS: DocTab[] = [
  // Funcionales (PRL + Admin) — documentación operativa.
  { id: 'guia-usuario',   label: 'Guía de uso',       adminOnly: false },
  { id: 'glosario',       label: 'Glosario',          adminOnly: false },
  { id: 'faq',            label: 'FAQ',               adminOnly: false },
  { id: 'changelog',      label: 'Novedades',         adminOnly: false },
  { id: 'roles-permisos', label: 'Roles y permisos',  adminOnly: false },
  // Técnicos (solo Admin) — detalle interno.
  { id: 'arquitectura',   label: 'Arquitectura',      adminOnly: true  },
  { id: 'integraciones',  label: 'Integraciones',     adminOnly: true  },
  { id: 'reglas-negocio', label: 'Reglas de negocio', adminOnly: true  },
  { id: 'data-flow',      label: 'Flujo de datos',    adminOnly: true  },
  { id: 'diagramas',      label: 'Diagramas',         adminOnly: true  },
  { id: SCHEMA_TAB_ID,    label: 'Schema BD',         adminOnly: true  },
];

/**
 * Renderiza el contenido de un capítulo concreto.
 * Aislado en su propio componente para que TanStack Query desmonte/monte
 * la query cuando cambia `chapterId` (clave única por tab).
 */
function ChapterContent({ chapterId }: { chapterId: string }) {
  const {
    data: content,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['doc-chapter', chapterId],
    queryFn: () => getDocChapter(chapterId),
    // Documentación servida desde classpath: virtualmente inmutable durante
    // la sesión. 5 min cubre cualquier hot-reload razonable en dev.
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-10/12" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-9/12" />
      </div>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          No se pudo cargar el capítulo «{chapterId}».
          {error instanceof Error && error.message ? (
            <span className="ml-1 font-mono text-xs">({error.message})</span>
          ) : null}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <ScrollArea className="h-[calc(100vh-260px)] pr-4">
      <MarkdownView content={content ?? ''} className="max-w-3xl" />
    </ScrollArea>
  );
}

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------

export function DocumentacionPage() {
  const { user } = useAuth();
  const isAdmin = user?.roles?.includes(ROL_ADMIN) ?? false;

  // Filtrado UX: un PRL no debe ver tabs que el backend rechazará.
  // El backend sigue siendo la fuente de verdad — esto es solo navegación.
  const visibleTabs = useMemo(
    () => DOC_TABS.filter((tab) => !tab.adminOnly || isAdmin),
    [isAdmin],
  );

  // Por defecto abrimos la guía de usuario: es el primer tab visible y
  // funciona tanto para PRL como para Admin.
  const [activeTab, setActiveTab] = useState<string>(
    () => visibleTabs[0]?.id ?? 'guia-usuario',
  );

  // Índice donde empieza el bloque técnico — usado para insertar un
  // separador visual cuando el usuario es Admin (PRL no ve técnicos).
  const firstTechnicalIndex = visibleTabs.findIndex((tab) => tab.adminOnly);

  return (
    <Card>
      <CardContent className="pt-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col gap-4">
          <TabsList className="h-auto flex-wrap justify-start gap-1 bg-muted/50 p-1">
            {visibleTabs.map((tab, index) => (
              <span key={tab.id} className="inline-flex items-center">
                {/* Separador entre el bloque funcional y el técnico.
                    Solo se renderiza para Admin (PRL no ve técnicos), y
                    solo justo antes del primer tab técnico. */}
                {firstTechnicalIndex > 0 && index === firstTechnicalIndex && (
                  <span
                    aria-hidden
                    className="mx-1 h-6 w-px self-center bg-border"
                    data-testid="doc-tabs-separator"
                  />
                )}
                <TabsTrigger
                  value={tab.id}
                  className="data-[state=active]:bg-background"
                  data-testid={`doc-tab-${tab.id}`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {tab.id === SCHEMA_TAB_ID ? (
                      <Database className="h-3.5 w-3.5" />
                    ) : (
                      <BookOpen className="h-3.5 w-3.5" />
                    )}
                    {tab.label}
                  </span>
                </TabsTrigger>
              </span>
            ))}
          </TabsList>

          {visibleTabs.map((tab) => (
            <TabsContent key={tab.id} value={tab.id} className="mt-0">
              {tab.id === SCHEMA_TAB_ID ? (
                <SchemaViewer />
              ) : (
                // Renderizado lazy: ChapterContent solo se monta cuando el
                // tab está activo, evitando N fetches al abrir la página.
                activeTab === tab.id && <ChapterContent chapterId={tab.id} />
              )}
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
