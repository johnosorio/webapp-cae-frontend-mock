---
name: view-spec
description: Genera el documento *-view-spec.md para una vista de webapp-cae-frontend-mock. Úsalo cuando el usuario diga "crea el spec de API de", "genera el view-spec de", "documenta los endpoints de", "qué APIs necesita la página", o cuando se identifique que una vista implementada no tiene su spec de API. Lee los componentes de la vista y los OpenAPI del arquitecto, mapea cada componente y acción a su endpoint, e identifica GAPs con contratos propuestos y ejemplos.
---

# View Spec — Generador de specs de API por vista

Genera un documento `*-view-spec.md` exhaustivo para una vista de `webapp-cae-frontend-mock`,
mapeando cada componente visible y cada acción disponible al endpoint que lo alimenta,
e identificando GAPs frente a los specs OpenAPI del arquitecto.

## Contexto del proyecto

- **Repo:** `/Users/john-thinkia/Developer/projects/thinkia-2026/ontime/portal-cae/repos/webapp-cae-frontend-mock`
- **Specs OpenAPI del arquitecto:**
  - `/Users/john-thinkia/Developer/projects/thinkia-2026/ontime/portal-cae/paquete/assets/api-pablo/api-spec/openapi-documents-api.yaml`
  - `/Users/john-thinkia/Developer/projects/thinkia-2026/ontime/portal-cae/paquete/assets/api-pablo/api-spec/openapi-suppliers-api.yaml`
- **Docs de GAPs existentes** (para no duplicar):
  - `paquete/assets/api-pablo/api-spec/dashboard-api-requirements.md`
  - `paquete/assets/api-pablo/api-spec/centro-documentacion-api-requirements.md`
  - `paquete/assets/api-pablo/api-spec/matriz-normativa-view-spec.md`
  - `paquete/assets/api-pablo/api-spec/tipos-documento-view-spec.md`
- **Destino del archivo generado:** `paquete/assets/api-pablo/api-spec/{vista}-view-spec.md`
- **Flujo arquitectónico:** `frontend → ws-cae-bff → ws-cae-documents-api / ws-cae-oracle-integration-api`. El BFF agrega y traduce. El frontend no conoce tablas Oracle.
- **Roles del sistema:** `cae-admin` (escritura + administración) · `cae-equipo-prl` (solo lectura)

## Cuándo se invoca

El usuario pasa el nombre de la vista como argumento, p.ej.:
- `/view-spec GestorDocumentos`
- `/view-spec Proveedores`
- `/view-spec EscenariosCae`

## Proceso

### Paso 1 — Localizar los archivos de la vista

Busca en `src/modules/` el `*Page.tsx` de la vista y todos los componentes que usa
(`*Table.tsx`, `*Tab.tsx`, `*Feed.tsx`, `*Panel.tsx`, `*Card.tsx`, etc.).
Lee cada archivo **completo**. Presta atención a:

- Interfaces TypeScript — cada campo es un dato que la vista necesita de la API
- Props de los componentes — revelan qué reciben y qué callbacks exponen
- Filtros y parámetros de búsqueda — cada filtro es un query param del endpoint
- Acciones (botones, toggles, dialogs de confirmación) — cada acción es una operación API
- Comentarios `// TODO: reemplazar con useQuery` — marcan el punto de conexión BFF
- Mock data hardcodeada — el `shape` del mock es el contrato esperado del endpoint

### Paso 2 — Leer los specs OpenAPI

Lee **completos** los dos YAMLs. Para cada operación que la vista necesita:
1. Busca el `operationId` o el `path` más probable
2. Anota la firma exacta (method, path, query params, request body, response schemas)
3. Compara campo a campo con lo que el frontend necesita

No hagas grep superficial: algunas operaciones tienen nombres no obvios.
Fíjate también en los schemas de componentes (`#/components/schemas/`) porque los
gaps suelen estar en campos ausentes dentro de schemas que sí existen.

### Paso 3 — Clasificar cada operación

Para cada operación que la vista requiere, clasifica como:

- ✅ **Existe y es usable tal cual** — documenta su firma real con ejemplo
- ⚠️ **Existe pero incompleto** — documenta qué falta (campos, params, semántica)
- ❌ **No existe** — propón el contrato completo

### Paso 4 — Generar el documento

Sigue el template de `references/template.md`. Reglas de calidad:

- **Granularidad de componente**: cada fila de la tabla §2 es un elemento visual
  distinto o una acción. No agrupar "toda la tabla" como una línea.
- **Mensajes de ejemplo realistas**: usa datos del dominio CAE (empresas como
  "Sacyr Chile", documentos como "Evaluación de Riesgos", códigos como "SC-P01").
  No uses `"string"` o `"example"` como valores.
- **GAPs con contrato propuesto en YAML**: cada GAP bloqueante o de prioridad alta
  debe incluir el schema YAML propuesto + al menos un ejemplo request + un ejemplo
  response 200 + el response de error más probable.
- **Preguntas abiertas para el arquitecto**: solo las que requieren decisión de
  modelo de datos o negocio, no preguntas técnicas de implementación obvias.
- **Prioridad**:
  - 🔴 Bloqueante — la vista no puede funcionar sin este endpoint/campo
  - 🟡 Alta — funcionalidad core degradada sin él
  - 🟢 Media — mejora o previsión para escalar

### Paso 5 — Escribir el archivo y confirmar

Escribe el documento en:
```
/Users/john-thinkia/Developer/projects/thinkia-2026/ontime/portal-cae/paquete/assets/api-pablo/api-spec/{vista-kebab}-view-spec.md
```

Termina con un resumen de:
- Nº de operaciones ✅ / ⚠️ / ❌
- Los 3 GAPs más bloqueantes
- Siguiente paso recomendado (p.ej. "presentar GAP-1 y GAP-3 al arquitecto antes de conectar el BFF")

## Referencia del template

Lee `references/template.md` para la estructura exacta del documento.
Los documentos existentes (`matriz-normativa-view-spec.md`, `tipos-documento-view-spec.md`)
son la referencia canónica de calidad — el output debe estar a ese nivel.
